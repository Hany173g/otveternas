import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const serializeOffer = (offer: any) => ({
  id: offer.id,
  userId: offer.authorId,
  userName: offer.author.name,
  title: offer.title,
  thumbnail: offer.thumbnail,
  content: offer.content,
  createdAt: offer.createdAt.toISOString(),
  updatedAt: offer.updatedAt.toISOString(),
  views: offer.views,
  status: offer.status,
  scheduledAt: offer.scheduledAt ? offer.scheduledAt.toISOString() : undefined,
  expiresAt: offer.expiresAt ? offer.expiresAt.toISOString() : undefined,
  // 💰 Pricing fields
  isFree: offer.isFree,
  price: offer.price,
})

export async function GET() {
  try {
    const now = new Date()
    const offers = await prisma.marketplaceOffer.findMany({
      where: {
        OR: [
          { status: 'ACTIVE' },
          { status: 'PENDING' },
        ],
        AND: [
          {
            OR: [
              { scheduledAt: null },
              { scheduledAt: { lte: now } },
            ],
          },
          {
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: now } },
            ],
          },
        ],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })
    return NextResponse.json({ offers: offers.map(serializeOffer) }, { status: 200 })
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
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

    const { title, thumbnail, content, downloadUrl, isFree, price } = await request.json()

    if (!title || !thumbnail || !content) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate pricing
    if (!isFree && (!price || price < 5 || price > 500)) {
      return NextResponse.json(
        { error: 'Price must be between $5 and $500 for paid items' },
        { status: 400 }
      )
    }

    const offer = await (prisma as any).marketplaceOffer.create({
      data: {
        title,
        thumbnail,
        content,
        downloadUrl: downloadUrl || null,
        authorId: session.user.id,
        isFree: isFree ?? true,
        price: isFree ? null : price,
      },
      include: {
        author: {
          select: { id: true, name: true },
        },
      },
    })

    return NextResponse.json(
      { offer: serializeOffer(offer) },
      { status: 201 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

