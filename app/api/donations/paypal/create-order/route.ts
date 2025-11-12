import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// تحديد الأسعار الصحيحة لكل tier
const tierPricing = {
  BRONZE: { minAmount: 5, maxAmount: 24.99 },
  SILVER: { minAmount: 25, maxAmount: 49.99 },
  GOLD: { minAmount: 50, maxAmount: Infinity }
}

function normalizeTier(tier: string) {
  const upper = tier.toUpperCase()
  if (!['BRONZE', 'SILVER', 'GOLD'].includes(upper)) {
    throw new Error('Invalid tier')
  }
  return upper as 'BRONZE' | 'SILVER' | 'GOLD'
}

function validateTierAmount(tier: 'BRONZE' | 'SILVER' | 'GOLD', amount: number): boolean {
  const pricing = tierPricing[tier]
  return amount >= pricing.minAmount && amount <= pricing.maxAmount
}

// PayPal API endpoints
const PAYPAL_API_BASE = process.env.PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com'

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET

async function getPayPalAccessToken(): Promise<string | null> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    console.error('PayPal credentials not configured')
    return null
  }

  try {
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
      console.error('PayPal auth failed:', await response.text())
      return null
    }

    const data = await response.json()
    return data.access_token
  } catch (error) {
    console.error('Error getting PayPal access token:', error)
    return null
  }
}

async function createPayPalOrder(amount: number, currency: string = 'USD'): Promise<string | null> {
  const accessToken = await getPayPalAccessToken()
  if (!accessToken) {
    return null
  }

  try {
    const response = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            amount: {
              currency_code: currency,
              value: amount.toFixed(2),
            },
            description: 'OTV Community Donation',
          },
        ],
        application_context: {
          brand_name: 'OTV Community',
          landing_page: 'NO_PREFERENCE',
          user_action: 'PAY_NOW',
          return_url: `${process.env.NEXTAUTH_URL}/donate?success=true`,
          cancel_url: `${process.env.NEXTAUTH_URL}/donate?canceled=true`,
        },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('PayPal order creation failed:', errorText)
      return null
    }

    const data = await response.json()
    return data.id
  } catch (error) {
    console.error('Error creating PayPal order:', error)
    return null
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { amount, tier, objectiveId } = await request.json()

    if (!amount || !tier) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const numericAmount = Number(amount)
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number' },
        { status: 400 }
      )
    }

    // 🔒 Server-side validation للـ tier والسعر
    const normalizedTier = normalizeTier(tier)
    
    // التحقق من صحة السعر للـ tier المطلوب
    if (!validateTierAmount(normalizedTier, numericAmount)) {
      const pricing = tierPricing[normalizedTier]
      console.error('Amount validation failed in create-order:', { 
        tier: normalizedTier, 
        amount: numericAmount, 
        expected: `${pricing.minAmount} - ${pricing.maxAmount === Infinity ? '∞' : pricing.maxAmount}` 
      })
      return NextResponse.json(
        { 
          error: `Invalid amount for ${normalizedTier} tier. Expected: $${pricing.minAmount}${pricing.maxAmount === Infinity ? '+' : ` - $${pricing.maxAmount}`}`,
          details: 'Amount does not match tier requirements'
        },
        { status: 400 }
      )
    }

    // Create real PayPal order
    const orderId = await createPayPalOrder(numericAmount)

    if (!orderId) {
      return NextResponse.json(
        { error: 'Failed to create PayPal order. Please check PayPal configuration.' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { orderId },
      { status: 200 }
    )
  } catch (error) {
    console.error('Error creating PayPal order:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
