import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

const validOfferStatuses = ['ACTIVE', 'SOLD', 'CLOSED', 'PENDING', 'REJECTED', 'EXPIRED'] as const
const validAdStatuses = ['ACTIVE', 'PENDING', 'REJECTED', 'EXPIRED'] as const

function canModerate(role?: string | null) {
  return role === 'ADMINISTRATOR' || role === 'MODERATOR'
}

const serializeOffer = (offer: any) => ({
  id: offer.id,
  title: offer.title,
  userName: offer.author.name,
  userId: offer.authorId,
  status: offer.status,
  createdAt: offer.createdAt.toISOString(),
  updatedAt: offer.updatedAt.toISOString(),
  scheduledAt: offer.scheduledAt ? offer.scheduledAt.toISOString() : undefined,
  expiresAt: offer.expiresAt ? offer.expiresAt.toISOString() : undefined,
})

const serializeAd = (ad: any) => ({
  id: ad.id,
  title: ad.title,
  userName: ad.owner.name,
  userId: ad.ownerId,
  status: ad.status,
  createdAt: ad.createdAt.toISOString(),
  updatedAt: ad.updatedAt.toISOString(),
  scheduledAt: ad.scheduledAt ? ad.scheduledAt.toISOString() : undefined,
  expiresAt: ad.expiresAt ? ad.expiresAt.toISOString() : undefined,
})

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const moderator = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!canModerate(moderator?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin or Moderator access required' },
        { status: 403 }
      )
    }

    const [offers, serverAds] = await Promise.all([
      prisma.marketplaceOffer.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
        },
      }),
      prisma.serverAd.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          owner: { select: { id: true, name: true } },
        },
      }),
    ])

    return NextResponse.json(
      {
        offers: offers.map(serializeOffer),
        serverAds: serverAds.map(serializeAd),
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const moderator = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!canModerate(moderator?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin or Moderator access required' },
        { status: 403 }
      )
    }

    const { type, id, status, scheduledAt, expiresAt } = await request.json()

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Type and ID are required' },
        { status: 400 }
      )
    }

    if (type === 'offer') {
      const updates: Record<string, any> = {}
      if (status) {
        const normalizedStatus = String(status).toUpperCase()
        if (!validOfferStatuses.includes(normalizedStatus as typeof validOfferStatuses[number])) {
          return NextResponse.json(
            { error: 'Invalid offer status' },
            { status: 400 }
          )
        }
        updates.status = normalizedStatus
      }
      if (scheduledAt !== undefined) {
        updates.scheduledAt = scheduledAt ? new Date(scheduledAt) : null
      }
      if (expiresAt !== undefined) {
        updates.expiresAt = expiresAt ? new Date(expiresAt) : null
      }

      if (Object.keys(updates).length === 0) {
        return NextResponse.json(
          { error: 'No updates provided' },
          { status: 400 }
        )
      }

      try {
        await prisma.marketplaceOffer.update({
          where: { id },
          data: updates,
        })
      } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          return NextResponse.json(
            { error: 'Offer not found' },
            { status: 404 }
          )
        }
        throw error
      }
    } else if (type === 'serverAd') {
      const updates: Record<string, any> = {}
      if (status) {
        const normalizedStatus = String(status).toUpperCase()
        if (!validAdStatuses.includes(normalizedStatus as typeof validAdStatuses[number])) {
          return NextResponse.json(
            { error: 'Invalid server ad status' },
            { status: 400 }
          )
        }
        updates.status = normalizedStatus
      }
      if (scheduledAt !== undefined) {
        updates.scheduledAt = scheduledAt ? new Date(scheduledAt) : null
      }
      if (expiresAt !== undefined) {
        updates.expiresAt = expiresAt ? new Date(expiresAt) : null
      }

      if (Object.keys(updates).length === 0) {
        return NextResponse.json(
          { error: 'No updates provided' },
          { status: 400 }
        )
      }

      try {
        await prisma.serverAd.update({
          where: { id },
          data: updates,
        })
      } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          return NextResponse.json(
            { error: 'Server ad not found' },
            { status: 404 }
          )
        }
        throw error
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid type' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { message: 'Post updated successfully' },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const moderator = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!canModerate(moderator?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin or Moderator access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const id = searchParams.get('id')

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Type and ID are required' },
        { status: 400 }
      )
    }

    if (type === 'offer') {
      try {
        await prisma.marketplaceOffer.delete({
          where: { id },
        })
      } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          return NextResponse.json(
            { error: 'Offer not found' },
            { status: 404 }
          )
        }
        throw error
      }
    } else if (type === 'serverAd') {
      try {
        await prisma.serverAd.delete({
          where: { id },
        })
      } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
          return NextResponse.json(
            { error: 'Server ad not found' },
            { status: 404 }
          )
        }
        throw error
      }
    } else {
      return NextResponse.json(
        { error: 'Invalid type' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { message: 'Post deleted successfully' },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

