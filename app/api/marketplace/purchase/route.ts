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

    const { offerId } = await request.json()

    if (!offerId) {
      return NextResponse.json(
        { error: 'Offer ID is required' },
        { status: 400 }
      )
    }

    // Get the offer details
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

    // Check if it's a free offer
    if (offer.isFree) {
      return NextResponse.json(
        { error: 'This offer is free, no payment required' },
        { status: 400 }
      )
    }

    // Check if user already purchased this offer
    const existingPurchase = await (prisma as any).purchase.findFirst({
      where: {
        buyerId: session.user.id,
        offerId: offerId
      }
    })

    if (existingPurchase) {
      return NextResponse.json(
        { error: 'You have already purchased this offer' },
        { status: 400 }
      )
    }

    // Check if user is trying to buy their own offer
    if (offer.authorId === session.user.id) {
      return NextResponse.json(
        { error: 'You cannot purchase your own offer' },
        { status: 400 }
      )
    }

    // Create PayPal order
    const paypalResponse = await fetch(`${process.env.PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await getPayPalAccessToken()}`,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: 'USD',
            value: offer.price.toString()
          },
          description: `Purchase: ${offer.title}`,
          custom_id: `marketplace_${offerId}_${session.user.id}`,
        }],
        application_context: {
          return_url: `${process.env.NEXTAUTH_URL}/marketplace/${offerId}?payment=success`,
          cancel_url: `${process.env.NEXTAUTH_URL}/marketplace/${offerId}?payment=cancelled`,
        }
      })
    })

    const paypalOrder = await paypalResponse.json()

    if (!paypalResponse.ok) {
      console.error('PayPal Error:', paypalOrder)
      return NextResponse.json(
        { error: 'Failed to create PayPal order' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      orderId: paypalOrder.id,
      approvalUrl: paypalOrder.links.find((link: any) => link.rel === 'approve')?.href
    })

  } catch (error) {
    console.error('Purchase error:', error)
    console.error('Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    })
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// Get PayPal Access Token
async function getPayPalAccessToken(): Promise<string> {
  console.log('Getting PayPal access token...')
  console.log('PayPal Base URL:', process.env.PAYPAL_BASE_URL)
  
  const response = await fetch(`${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': `Basic ${Buffer.from(`${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`).toString('base64')}`,
    },
    body: 'grant_type=client_credentials'
  })

  const data = await response.json()
  
  if (!response.ok) {
    console.error('PayPal token error:', data)
    throw new Error(`PayPal authentication failed: ${data.error_description || data.error}`)
  }
  
  console.log('PayPal access token obtained successfully')
  return data.access_token
}
