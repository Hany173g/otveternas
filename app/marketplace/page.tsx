import { Metadata } from 'next'
import MarketplaceClient from '@/components/MarketplaceClient'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Marketplace - OTV Community',
  description: 'Commission systems, quests, and entire worlds built to evolve Tibia beyond nostalgia.',
  keywords: 'Tibia marketplace, game development marketplace, buy sell offers, Tibia scripts, game development tools',
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function MarketplacePage() {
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

  // Get reaction counts for each offer
  const offerIds = offers.map(offer => offer.id)
  const reactions = await (prisma as any).reaction.findMany({
    where: {
      marketplaceOfferId: { in: offerIds }
    },
    select: {
      marketplaceOfferId: true,
      type: true
    }
  })

  const serializedOffers = offers.map((offer) => {
    const offerReactions = reactions.filter((r: any) => r.marketplaceOfferId === offer.id)
    const likes = offerReactions.filter((r: any) => r.type === 'LIKE').length
    const dislikes = offerReactions.filter((r: any) => r.type === 'DISLIKE').length
    const score = likes - dislikes
    
    return {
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
      likes,
      dislikes,
      score, // للـ sorting
      // 💰 Pricing fields
      isFree: (offer as any).isFree ?? true,
      price: (offer as any).price ?? null,
    }
  })

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Marketplace</h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg">
          Rally creators who craft daring mechanics, cinematic quests, and custom experiences for the next era of Tibia.
        </p>
      </div>

      <MarketplaceClient initialOffers={serializedOffers} />
    </div>
  )
}

