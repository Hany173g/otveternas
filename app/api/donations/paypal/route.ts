import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const PAYPAL_API_BASE = process.env.PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com'

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET

async function getPayPalAccessToken(): Promise<string | null> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    console.error('PayPal credentials not configured')
    console.error('CLIENT_ID exists:', !!PAYPAL_CLIENT_ID)
    console.error('CLIENT_SECRET exists:', !!PAYPAL_CLIENT_SECRET)
    return null
  }

  try {
    console.log('Attempting PayPal auth with base URL:', PAYPAL_API_BASE)
    const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64')
    const response = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('PayPal auth failed with status:', response.status)
      console.error('PayPal auth error response:', errorText)
      return null
    }

    const data = await response.json()
    console.log('PayPal auth successful')
    return data.access_token
  } catch (error) {
    console.error('Error getting PayPal access token:', error)
    return null
  }
}

async function capturePayPalOrder(orderId: string): Promise<{ success: boolean; amount?: number }> {
  console.log('Attempting to capture PayPal order:', orderId)
  const accessToken = await getPayPalAccessToken()
  if (!accessToken) {
    console.error('No access token available for capture')
    return { success: false }
  }

  try {
    console.log('Sending capture request to PayPal...')
    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('PayPal capture failed with status:', response.status)
      console.error('PayPal capture error response:', errorText)
      return { success: false }
    }

    const data = await response.json()
    console.log('PayPal capture response:', JSON.stringify(data, null, 2))
    
    if (data.status === 'COMPLETED') {
      const amount = parseFloat(data.purchase_units[0]?.payments?.captures[0]?.amount?.value || '0')
      console.log('Payment captured successfully, amount:', amount)
      return { success: true, amount }
    }

    console.error('Payment not completed, status:', data.status)
    return { success: false }
  } catch (error) {
    console.error('Error capturing PayPal order:', error)
    return { success: false }
  }
}

const tierOrder: Record<string, number> = {
  NONE: 0,
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
}

// تحديد الأسعار الصحيحة لكل tier
const tierPricing = {
  BRONZE: { minAmount: 5, maxAmount: 24.99 },
  SILVER: { minAmount: 25, maxAmount: 49.99 },
  GOLD: { minAmount: 50, maxAmount: Infinity }
}

function validateTierAmount(tier: 'BRONZE' | 'SILVER' | 'GOLD', amount: number): boolean {
  const pricing = tierPricing[tier]
  return amount >= pricing.minAmount && amount <= pricing.maxAmount
}

function normalizeTier(tier: string) {
  const upper = tier.toUpperCase()
  if (!['BRONZE', 'SILVER', 'GOLD'].includes(upper)) {
    throw new Error('Invalid tier')
  }
  return upper as 'BRONZE' | 'SILVER' | 'GOLD'
}

export async function POST(request: Request) {
  try {
    console.log('=== PayPal Payment Processing Started ===')
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      console.error('Unauthorized payment attempt')
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { orderId, amount, tier, objectiveId } = await request.json()
    console.log('Payment request data:', { orderId, amount, tier, objectiveId })

    if (!orderId || !amount || !tier) {
      console.error('Missing required fields:', { orderId: !!orderId, amount: !!amount, tier: !!tier })
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Verify and capture the PayPal order
    const captureResult = await capturePayPalOrder(orderId)

    if (!captureResult.success) {
      console.error('PayPal capture failed for order:', orderId)
      console.log('PAYPAL_BYPASS_COMPLIANCE value:', process.env.PAYPAL_BYPASS_COMPLIANCE)
      
      // للتطوير: تجاهل أخطاء PayPal Sandbox
      if (process.env.PAYPAL_BYPASS_COMPLIANCE === 'true') {
        console.log('🚨 DEVELOPMENT MODE: Bypassing PayPal capture failure')
        console.log('⚠️  This is for testing only - payment was NOT actually processed!')
        
        // محاكاة دفع ناجح للتطوير - نكمل العملية عادي
        const simulatedAmount = Number(amount)
        const bypassTier = normalizeTier(tier)
        
        // حتى في الـ bypass، لازم نتحقق من الـ tier والسعر
        if (!validateTierAmount(bypassTier, simulatedAmount)) {
          const pricing = tierPricing[bypassTier]
          return NextResponse.json(
            { 
              error: `Invalid amount for ${bypassTier} tier. Expected: $${pricing.minAmount}${pricing.maxAmount === Infinity ? '+' : ` - $${pricing.maxAmount}`}`,
              details: 'Amount validation failed even in bypass mode'
            },
            { status: 400 }
          )
        }
        
        const user = await prisma.user.findUnique({
          where: { id: session.user.id },
          select: {
            id: true,
            donationTier: true,
          },
        })

        if (!user) {
          return NextResponse.json(
            { error: 'User not found' },
            { status: 404 }
          )
        }

        if (objectiveId) {
          const objectiveExists = await prisma.donationObjective.findUnique({
            where: { id: objectiveId },
            select: { id: true },
          })

          if (!objectiveExists) {
            return NextResponse.json(
              { error: 'Objective not found' },
              { status: 404 }
            )
          }
        }

        const createdDonation = await prisma.$transaction(async (tx) => {
          const createdDonation = await tx.donation.create({
            data: {
              amount: simulatedAmount,
              tier: bypassTier,
              donorId: user.id,
              objectiveId: objectiveId ?? null,
            },
            include: {
              objective: true,
            },
          })

          if (objectiveId) {
            const updatedObjective = await tx.donationObjective.update({
              where: { id: objectiveId },
              data: {
                currentAmount: {
                  increment: simulatedAmount,
                },
              },
            })

            if (updatedObjective.currentAmount >= updatedObjective.targetAmount && updatedObjective.status !== 'COMPLETED') {
              await tx.donationObjective.update({
                where: { id: objectiveId },
                data: { status: 'COMPLETED' },
              })
            }
          }

          const currentTierRank = tierOrder[user.donationTier]
          const newTierRank = tierOrder[bypassTier]
          if (newTierRank > currentTierRank) {
            await tx.user.update({
              where: { id: user.id },
              data: { donationTier: bypassTier },
            })
          }

          return createdDonation
        })

        return NextResponse.json(
          {
            donation: {
              id: createdDonation.id,
              amount: createdDonation.amount,
              tier: createdDonation.tier,
              createdAt: createdDonation.createdAt.toISOString(),
              objectiveId: createdDonation.objectiveId,
            },
            message: '🚨 SIMULATED DONATION (Development Mode)',
            warning: 'This payment was simulated - no real money was processed!'
          },
          { status: 201 }
        )
      }
      
      return NextResponse.json(
        { 
          error: 'Payment verification failed. Please contact support if payment was processed.',
          details: 'PayPal order capture failed',
          orderId: orderId
        },
        { status: 400 }
      )
    }

    // Use the actual captured amount from PayPal
    const actualAmount = captureResult.amount || Number(amount)
    const numericAmount = Math.round(actualAmount)
    
    if (numericAmount <= 0) {
      return NextResponse.json(
        { error: 'Invalid payment amount' },
        { status: 400 }
      )
    }

    const normalizedTier = normalizeTier(tier)

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        donationTier: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    if (objectiveId) {
      const objectiveExists = await prisma.donationObjective.findUnique({
        where: { id: objectiveId },
        select: { id: true },
      })

      if (!objectiveExists) {
        return NextResponse.json(
          { error: 'Objective not found' },
          { status: 404 }
        )
      }
    }

    const createdDonation = await prisma.$transaction(async (tx) => {
      const createdDonation = await tx.donation.create({
        data: {
          amount: numericAmount,
          tier: normalizedTier,
          donorId: user.id,
          objectiveId: objectiveId ?? null,
        },
        include: {
          objective: true,
        },
      })

      if (objectiveId) {
        const updatedObjective = await tx.donationObjective.update({
          where: { id: objectiveId },
          data: {
            currentAmount: {
              increment: numericAmount,
            },
          },
        })

        if (updatedObjective.currentAmount >= updatedObjective.targetAmount && updatedObjective.status !== 'COMPLETED') {
          await tx.donationObjective.update({
            where: { id: objectiveId },
            data: { status: 'COMPLETED' },
          })
        }
      }

      const currentTierRank = tierOrder[user.donationTier]
      const newTierRank = tierOrder[normalizedTier]
      if (newTierRank > currentTierRank) {
        await tx.user.update({
          where: { id: user.id },
          data: { donationTier: normalizedTier },
        })
      }

      return createdDonation
    })

    return NextResponse.json(
      {
        donation: {
          id: createdDonation.id,
          amount: createdDonation.amount,
          tier: createdDonation.tier,
          createdAt: createdDonation.createdAt.toISOString(),
          objectiveId: createdDonation.objectiveId,
        },
        message: 'Donation processed successfully',
      },
      { status: 201 }
    )
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Invalid tier') {
      return NextResponse.json(
        { error: 'Invalid donation tier' },
        { status: 400 }
      )
    }

    console.error('Error processing donation:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
