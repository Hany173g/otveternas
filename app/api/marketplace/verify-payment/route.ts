import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { orderId, offerId } = await request.json()

    if (!orderId || !offerId) {
      return NextResponse.json(
        { error: 'Order ID and Offer ID are required' },
        { status: 400 }
      )
    }

    // Verify payment with PayPal
    const paypalResponse = await fetch(`${process.env.PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await getPayPalAccessToken()}`,
      }
    })

    const paypalResult = await paypalResponse.json()

    if (!paypalResponse.ok || paypalResult.status !== 'COMPLETED') {
      return NextResponse.json(
        { error: 'Payment verification failed' },
        { status: 400 }
      )
    }

    // Get offer details
    const offer = await (prisma as any).marketplaceOffer.findUnique({
      where: { id: offerId },
      include: {
        author: {
          select: { id: true, name: true }
        }
      }
    })

    if (!offer) {
      return NextResponse.json(
        { error: 'Offer not found' },
        { status: 404 }
      )
    }

    // Check if purchase already exists (prevent double processing)
    const existingPurchase = await (prisma as any).purchase.findFirst({
      where: {
        buyerId: session.user.id,
        offerId: offerId
      }
    })

    if (existingPurchase) {
      return NextResponse.json({
        message: 'Purchase already recorded',
        downloadUrl: offer.downloadUrl
      })
    }

    // Create purchase record
    const purchase = await (prisma as any).purchase.create({
      data: {
        amount: offer.price,
        buyerId: session.user.id,
        sellerId: offer.authorId,
        offerId: offerId
      }
    })

    // Remove from cart if it exists
    await (prisma as any).cartItem.deleteMany({
      where: {
        userId: session.user.id,
        offerId: offerId
      }
    }).catch(() => {}) // Ignore if not in cart

    return NextResponse.json({
      message: 'Purchase completed successfully',
      purchaseId: purchase.id,
      downloadUrl: offer.downloadUrl
    })

  } catch (error) {
    console.error('Payment verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Get PayPal Access Token
async function getPayPalAccessToken(): Promise<string> {
  const response = await fetch(`${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,
    },
    body: 'grant_type=client_credentials'
  })

  const data = await response.json()
  return data.access_token
}
