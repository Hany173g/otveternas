import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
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
})

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const offer = await prisma.marketplaceOffer.update({
      where: { id: params.id },
      data: { views: { increment: 1 } },
      include: {
        author: { select: { id: true, name: true } },
      },
    })

    return NextResponse.json({ offer: serializeOffer(offer) }, { status: 200 })
  } catch (error: unknown) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Offer not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

