import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import ViewTracker from '@/components/ViewTracker'
// import ServerAdReactions from '@/components/ServerAdReactions'

interface ServerAdPageProps {
  params: { slug: string }
}

// View tracking is handled by client-side ViewTracker component

export async function generateMetadata({ params }: ServerAdPageProps): Promise<Metadata> {
  const ad = await (prisma as any).serverAd.findUnique({
    where: { 
      slug: params.slug,
      status: 'ACTIVE'
    },
    select: {
      title: true,
      description: true,
      thumbnail: true
    }
  })

  if (!ad) {
    return {
      title: 'Server Ad Not Found',
      description: 'The requested server advertisement could not be found.'
    }
  }

  return {
    title: `${ad.title} - OTV Server Ads`,
    description: ad.description.substring(0, 160),
    openGraph: {
      title: ad.title,
      description: ad.description.substring(0, 160),
      images: [ad.thumbnail],
    },
  }
}

export default async function ServerAdPage({ params }: ServerAdPageProps) {
  const session = await getServerSession(authOptions)
  
  // Find server ad by ID
  let ad = await (prisma as any).serverAd.findUnique({
    where: { 
      id: params.slug,
      status: 'ACTIVE' // Now that ads are activated
    },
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

  if (!ad) {
    notFound()
  }

  // جلب الـ reactions
  const reactions = await (prisma as any).reaction.groupBy({
    by: ['type'],
    where: { serverAdId: ad.id },
    _count: { type: true },
  })

  const likes = reactions.find((r: any) => r.type === 'LIKE')?._count?.type || 0
  const dislikes = reactions.find((r: any) => r.type === 'DISLIKE')?._count?.type || 0

  const adWithReactions = {
    ...ad,
    likes,
    dislikes,
  }

  // View tracking is handled by client-side ViewTracker component

  const serializedAd = {
    id: adWithReactions.id,
    userId: adWithReactions.ownerId,
    userName: adWithReactions.owner.name,
    userTier: adWithReactions.owner.donationTier,
    title: adWithReactions.title,
    slug: adWithReactions.slug,
    description: adWithReactions.description,
    serverUrl: adWithReactions.serverUrl,
    thumbnail: adWithReactions.thumbnail,
    videoUrl: adWithReactions.videoUrl,
    status: adWithReactions.status,
    views: adWithReactions.views,
    likes: adWithReactions.likes,
    dislikes: adWithReactions.dislikes,
    createdAt: adWithReactions.createdAt.toISOString(),
    updatedAt: adWithReactions.updatedAt.toISOString(),
    scheduledAt: adWithReactions.scheduledAt ? adWithReactions.scheduledAt.toISOString() : undefined,
    expiresAt: adWithReactions.expiresAt ? adWithReactions.expiresAt.toISOString() : undefined,
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Client-side view tracking */}
      <ViewTracker contentType="serverAd" contentId={serializedAd.id} />
      
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
            <a href="/server-ads" className="hover:text-blue-600 dark:hover:text-blue-400">
              Server Ads
            </a>
            <span>/</span>
            <span>{serializedAd.title}</span>
          </div>
          
          <h1 className="text-3xl font-bold mb-4">{serializedAd.title}</h1>
          
          {/* Meta Info */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <div className="flex items-center gap-1">
              <span className={`${
                serializedAd.userTier === 'GOLD' ? 'text-yellow-500' :
                serializedAd.userTier === 'SILVER' ? 'text-gray-400' :
                'text-orange-600'
              }`}>
                {serializedAd.userTier === 'GOLD' ? '🥇' : serializedAd.userTier === 'SILVER' ? '🥈' : '🥉'} {serializedAd.userName}
              </span>
              <span className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                {serializedAd.userTier}
              </span>
            </div>
            
            {/* Views removed from header - only in sidebar */}
            
            <div className="flex items-center gap-1">
              <span>📅 {new Date(serializedAd.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Image/Video */}
            <div className="relative aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
              {serializedAd.videoUrl ? (
                <video
                  src={serializedAd.videoUrl}
                  controls
                  className="w-full h-full object-cover"
                  poster={serializedAd.thumbnail}
                />
              ) : (
                <img
                  src={serializedAd.thumbnail}
                  alt={serializedAd.title}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Description */}
            <div className="prose dark:prose-invert max-w-none">
              <h2 className="text-xl font-semibold mb-3">About This Server</h2>
              <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                {serializedAd.description}
              </div>
            </div>

            {/* 👍👎 Like/Dislike Buttons */}
            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
              <div className="flex items-center gap-4 mb-4">
                <h3 className="text-lg font-semibold">What do you think?</h3>
              </div>
              
              {/* Like/Dislike Interactive Buttons */}
              <div className="flex items-center gap-6">
                <form action="/api/reactions" method="POST" className="inline">
                  <input type="hidden" name="contentType" value="serverAd" />
                  <input type="hidden" name="contentId" value={serializedAd.id} />
                  <input type="hidden" name="reactionType" value="LIKE" />
                  <button 
                    type="submit"
                    disabled={!session?.user}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-green-200 hover:bg-green-50 dark:border-green-700 dark:hover:bg-green-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="text-green-600">👍</span>
                    <span className="font-semibold text-green-600">{serializedAd.likes}</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Like</span>
                  </button>
                </form>
                
                <form action="/api/reactions" method="POST" className="inline">
                  <input type="hidden" name="contentType" value="serverAd" />
                  <input type="hidden" name="contentId" value={serializedAd.id} />
                  <input type="hidden" name="reactionType" value="DISLIKE" />
                  <button 
                    type="submit"
                    disabled={!session?.user}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-200 hover:bg-red-50 dark:border-red-700 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="text-red-600">👎</span>
                    <span className="font-semibold text-red-600">{serializedAd.dislikes}</span>
                    <span className="text-sm text-gray-600 dark:text-gray-400">Dislike</span>
                  </button>
                </form>
              </div>
              
              {!session?.user && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
                  Please login to like or dislike this server ad.
                </p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Server Info Card */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
              <h3 className="text-lg font-semibold mb-4">Server Information</h3>
              
              <div className="space-y-4">
                {/* Server URL Display */}
                <div className="text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Server URL:</span>
                  <a
                    href={serializedAd.serverUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-blue-600 dark:text-blue-400 hover:underline mt-1 break-all"
                  >
                    {serializedAd.serverUrl}
                  </a>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{serializedAd.likes}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Likes</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-gray-600">{serializedAd.views}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Views</div>
                  </div>
                </div>

                {/* Owner Info */}
                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Advertiser</div>
                  <div className="flex items-center gap-2">
                    <span className={`text-lg ${
                      serializedAd.userTier === 'GOLD' ? 'text-yellow-500' :
                      serializedAd.userTier === 'SILVER' ? 'text-gray-400' :
                      'text-orange-600'
                    }`}>
                      {serializedAd.userTier === 'GOLD' ? '🥇' : serializedAd.userTier === 'SILVER' ? '🥈' : '🥉'}
                    </span>
                    <div>
                      <div className="font-semibold">{serializedAd.userName}</div>
                      <div className="text-xs text-gray-500">{serializedAd.userTier} Tier</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
