import { Metadata } from 'next'
import ServerAdsClient from '@/components/ServerAdsClient'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Server Ads - OTV Community',
  description: 'Discover and advertise game servers. Find the perfect Tibia server or advertise your own.',
  keywords: 'server ads, game servers, Tibia servers, server advertising, game server listings',
}

export default async function ServerAdsPage() {
  const now = new Date()
  const ads = await prisma.serverAd.findMany({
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
      owner: {
        select: {
          id: true,
          name: true,
          donationTier: true,
        },
      },
    },
  })

  // Get reactions for all ads
  const adIds = ads.map(ad => ad.id)
  const reactions = await (prisma as any).reaction.groupBy({
    by: ['serverAdId', 'type'],
    where: { 
      serverAdId: { in: adIds },
      type: { in: ['LIKE', 'DISLIKE'] }
    },
    _count: { type: true },
  })

  const serializedAds = ads.map((ad) => {
    // Calculate likes and dislikes for this ad
    const adReactions = reactions.filter((r: any) => r.serverAdId === ad.id)
    const likes = adReactions.find((r: any) => r.type === 'LIKE')?._count?.type || 0
    const dislikes = adReactions.find((r: any) => r.type === 'DISLIKE')?._count?.type || 0

    return {
      id: ad.id,
      userId: ad.ownerId,
      userName: ad.owner.name,
      userTier: ad.owner.donationTier,
      title: ad.title,
      slug: ad.slug,
      description: ad.description,
      serverUrl: ad.serverUrl,
      thumbnail: ad.thumbnail,
      status: ad.status,
      createdAt: ad.createdAt.toISOString(),
      updatedAt: ad.updatedAt.toISOString(),
      views: ad.views,
      likes,
      dislikes,
      scheduledAt: ad.scheduledAt ? ad.scheduledAt.toISOString() : undefined,
      expiresAt: ad.expiresAt ? ad.expiresAt.toISOString() : undefined,
    }
  })

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Server Ads</h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg">
          Discover game servers or advertise your own. Perfect for Tibia developers and game developers.
        </p>
      </div>

      {/* Invisible header images for future ads */}
      <div className="mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 bg-transparent border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg flex items-center justify-center">
            <span className="text-gray-400 dark:text-gray-600 text-sm">Ad Space 1</span>
          </div>
          <div className="h-32 bg-transparent border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg flex items-center justify-center">
            <span className="text-gray-400 dark:text-gray-600 text-sm">Ad Space 2</span>
          </div>
          <div className="h-32 bg-transparent border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg flex items-center justify-center">
            <span className="text-gray-400 dark:text-gray-600 text-sm">Ad Space 3</span>
          </div>
        </div>
      </div>

      <ServerAdsClient initialAds={serializedAds} />
    </div>
  )
}

