'use client'

import { useState, useMemo } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Plus, Search, Calendar, ExternalLink, ThumbsUp, ThumbsDown, Filter } from 'lucide-react'
import { format } from 'date-fns'
import ReactionButtons from './ReactionButtons'

interface ServerAd {
  id: string
  userId: string
  userName: string
  userTier: string
  title: string
  slug: string
  description: string
  serverUrl: string
  thumbnail: string
  videoUrl?: string | null
  status: string
  views: number
  likes: number
  dislikes: number
  createdAt: Date | string
  updatedAt: Date | string
  scheduledAt?: Date | string
  expiresAt?: Date | string
}

interface ServerAdsClientProps {
  initialAds: ServerAd[]
}

export default function ServerAdsClient({ initialAds }: ServerAdsClientProps) {
  const { data: sessionData } = useSession()
  const [ads, setAds] = useState<ServerAd[]>(initialAds)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'views'>('newest')

  // 🎯 Tier priority for sorting
  const getTierPriority = (tier: string): number => {
    switch (tier) {
      case 'GOLD': return 3
      case 'SILVER': return 2
      case 'BRONZE': return 1
      default: return 0
    }
  }

  // 🔄 Sorting logic
  const sortedAndFilteredAds = useMemo(() => {
    const filtered = ads.filter((ad) =>
      ad.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ad.description.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return filtered.sort((a, b) => {
      // أولاً: ترتيب حسب الـ tier priority (Gold أول، Silver تاني)
      const aPriority = getTierPriority(a.userTier)
      const bPriority = getTierPriority(b.userTier)
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority // أعلى priority أول
      }

      // ثانياً: ترتيب حسب الـ sort option
      switch (sortBy) {
        case 'popular':
          const aScore = a.likes - a.dislikes
          const bScore = b.likes - b.dislikes
          return bScore - aScore
        case 'views':
          return b.views - a.views
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
    })
  }, [ads, searchQuery, sortBy])

  return (
    <div>
      <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col md:flex-row gap-4 flex-1">
          <div className="relative flex-1 w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search server ads..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular' | 'views')}
              className="appearance-none bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="newest">Newest First</option>
              <option value="popular">Most Popular</option>
              <option value="views">Most Viewed</option>
            </select>
            <Filter className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none" />
          </div>
        </div>

        {sessionData && (
          <Link
            href="/server-ads/create"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Ad
          </Link>
        )}
      </div>

      {sortedAndFilteredAds.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
            {searchQuery ? 'No server ads found matching your search.' : 'No server ads available yet.'}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sortedAndFilteredAds.map((ad: ServerAd) => (
            <div
              key={ad.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-all overflow-hidden group"
            >
              {/* 🖼️ Clickable Image - يوديك لصفحة التفاصيل */}
              <Link href={`/server-ads/${ad.slug || ad.id}`} className="block">
                <div className="relative h-48 bg-gray-200 dark:bg-gray-700 cursor-pointer">
                  <img
                    src={ad.thumbnail}
                    alt={ad.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      target.src = 'https://via.placeholder.com/400x300?text=Server+Ad'
                    }}
                  />
                  {/* Video indicator */}
                  {ad.videoUrl && (
                    <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" />
                      Video
                    </div>
                  )}
                  {/* Tier Badge */}
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded text-xs font-semibold ${
                    ad.userTier === 'GOLD' ? 'bg-yellow-500 text-white' :
                    ad.userTier === 'SILVER' ? 'bg-gray-400 text-white' :
                    'bg-orange-600 text-white'
                  }`}>
                    {ad.userTier === 'GOLD' ? '🥇' : ad.userTier === 'SILVER' ? '🥈' : '🥉'} {ad.userTier}
                  </div>
                </div>
              </Link>
              <div className="p-4">
                {/* 📝 Clickable Title */}
                <Link href={`/server-ads/${ad.slug || ad.id}`}>
                  <h3 className="text-xl font-bold mb-2 line-clamp-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer">
                    {ad.title}
                  </h3>
                </Link>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4 line-clamp-3">{ad.description}</p>
                
                {/* 👍👎 Like/Dislike - بس في الـ details page */}

                {/* 📊 Stats - Views removed, only likes/dislikes and date */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="w-4 h-4" />
                      {ad.likes}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsDown className="w-4 h-4" />
                      {ad.dislikes}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-500">
                    {format(new Date(ad.createdAt), 'MMM d, yyyy')}
                  </span>
                </div>

                {/* 🔗 Actions */}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-500 dark:text-gray-500">By {ad.userName}</p>
                  <a
                    href={ad.serverUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline text-sm font-semibold"
                    onClick={(e) => e.stopPropagation()} // منع الـ click من الانتشار للـ card
                  >
                    Visit <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

