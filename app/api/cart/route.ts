import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET - Get user's cart items
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const cartItems = await (prisma as any).cartItem.findMany({
      where: { userId: session.user.id },
      include: {
        offer: {
          include: {
            author: {
              select: { id: true, name: true }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    const serializedItems = cartItems.map((item: any) => ({
      id: item.id,
      addedAt: item.createdAt.toISOString(),
      offer: {
        id: item.offer.id,
        title: item.offer.title,
        thumbnail: item.offer.thumbnail,
        price: item.offer.price,
        isFree: item.offer.isFree,
        author: {
          id: item.offer.author.id,
          name: item.offer.author.name
        }
      }
    }))

    return NextResponse.json({ items: serializedItems })

  } catch (error) {
    console.error('Get cart error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Add item to cart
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

    // Check if offer exists and is paid
    const offer = await (prisma as any).marketplaceOffer.findUnique({
      where: { id: offerId }
    })

    if (!offer) {
      return NextResponse.json(
        { error: 'Offer not found' },
        { status: 404 }
      )
    }

    if (offer.isFree) {
      return NextResponse.json(
        { error: 'Cannot add free items to cart' },
        { status: 400 }
      )
    }

    if (offer.authorId === session.user.id) {
      return NextResponse.json(
        { error: 'Cannot add your own offer to cart' },
        { status: 400 }
      )
    }

    // Check if already purchased
    const existingPurchase = await (prisma as any).purchase.findFirst({
      where: {
        buyerId: session.user.id,
        offerId: offerId
      }
    })

    if (existingPurchase) {
      return NextResponse.json(
        { error: 'You have already purchased this item' },
        { status: 400 }
      )
    }

    // Add to cart (or update if already exists)
    const cartItem = await (prisma as any).cartItem.upsert({
      where: {
        userId_offerId: {
          userId: session.user.id,
          offerId: offerId
        }
      },
      update: {
        createdAt: new Date() // Update timestamp
      },
      create: {
        userId: session.user.id,
        offerId: offerId
      }
    })

    return NextResponse.json({
      message: 'Item added to cart',
      cartItemId: cartItem.id
    })

  } catch (error) {
    console.error('Add to cart error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Remove item from cart
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const offerId = searchParams.get('offerId')

    if (!offerId) {
      return NextResponse.json(
        { error: 'Offer ID is required' },
        { status: 400 }
      )
    }

    await (prisma as any).cartItem.deleteMany({
      where: {
        userId: session.user.id,
        offerId: offerId
      }
    })

    return NextResponse.json({
      message: 'Item removed from cart'
    })

  } catch (error) {
    console.error('Remove from cart error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
