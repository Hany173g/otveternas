'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Eye, Calendar, User, ExternalLink, Play, Pause } from 'lucide-react'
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
  createdAt: string
  updatedAt: string
  scheduledAt?: string
  expiresAt?: string
}

interface ServerAdDetailsProps {
  ad: ServerAd
  viewerCanReact: boolean
  currentUserId?: string
}

const getTierColor = (tier: string) => {
  switch (tier) {
    case 'GOLD': return 'text-yellow-500'
    case 'SILVER': return 'text-gray-400'
    case 'BRONZE': return 'text-orange-600'
    default: return 'text-gray-600'
  }
}

const getTierBadge = (tier: string) => {
  switch (tier) {
    case 'GOLD': return '🥇'
    case 'SILVER': return '🥈'
    case 'BRONZE': return '🥉'
    default: return '👤'
  }
}

function ServerAdDetails({ ad, viewerCanReact, currentUserId }: ServerAdDetailsProps) {
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)
  const [videoError, setVideoError] = useState(false)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-2">
          <Link href="/server-ads" className="hover:text-blue-600 dark:hover:text-blue-400">
            Server Ads
          </Link>
          <span>/</span>
          <span>{ad.title}</span>
        </div>
        
        <h1 className="text-3xl font-bold mb-4">{ad.title}</h1>
        
        {/* Meta Info */}
        <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
          <div className="flex items-center gap-1">
            <User className="w-4 h-4" />
            <span className={getTierColor(ad.userTier)}>
              {getTierBadge(ad.userTier)} {ad.userName}
            </span>
            <span className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
              {ad.userTier}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <Eye className="w-4 h-4" />
            <span>{ad.views.toLocaleString('en-US')} views</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Calendar className="w-4 h-4" />
            <span>{formatDate(ad.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Thumbnail/Video */}
          <div className="relative aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
            {ad.videoUrl && !videoError ? (
              <div className="relative w-full h-full">
                {isVideoPlaying ? (
                  <video
                    src={ad.videoUrl}
                    controls
                    autoPlay
                    className="w-full h-full object-cover"
                    onError={() => setVideoError(true)}
                    poster={ad.thumbnail}
                  />
                ) : (
                  <div 
                    className="relative w-full h-full cursor-pointer group"
                    onClick={() => setIsVideoPlaying(true)}
                  >
                    <Image
                      src={ad.thumbnail}
                      alt={ad.title}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center group-hover:bg-opacity-40 transition-all">
                      <div className="bg-white bg-opacity-90 rounded-full p-4 group-hover:scale-110 transition-transform">
                        <Play className="w-8 h-8 text-gray-800 ml-1" />
                      </div>
                    </div>
                    <div className="absolute top-4 left-4 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-sm">
                      🎥 Video Available
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Image
                src={ad.thumbnail}
                alt={ad.title}
                fill
                className="object-cover"
              />
            )}
          </div>

          {/* Description */}
          <div className="prose dark:prose-invert max-w-none">
            <h2 className="text-xl font-semibold mb-3">About This Server</h2>
            <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
              {ad.description}
            </div>
          </div>

          {/* Reactions */}
          <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
            <ReactionButtons
              contentType="serverAd"
              contentId={ad.id}
            />
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Server Info Card */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Server Information</h3>
            
            <div className="space-y-4">
              {/* Join Server Button */}
              <a
                href={ad.serverUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
              >
                <ExternalLink className="w-5 h-5" />
                Join Server
              </a>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">{ad.likes}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Likes</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-600">{ad.views}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Views</div>
                </div>
              </div>

              {/* Owner Info */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Advertiser</div>
                <div className="flex items-center gap-2">
                  <span className={`text-lg ${getTierColor(ad.userTier)}`}>
                    {getTierBadge(ad.userTier)}
                  </span>
                  <div>
                    <div className="font-semibold">{ad.userName}</div>
                    <div className="text-xs text-gray-500">{ad.userTier} Tier</div>
                  </div>
                </div>
              </div>

              {/* Dates */}
              <div className="pt-4 border-t border-gray-200 dark:border-gray-700 text-sm">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600 dark:text-gray-400">Published:</span>
                  <span>{formatDate(ad.createdAt)}</span>
                </div>
                {ad.expiresAt && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Expires:</span>
                    <span className="text-red-600">{formatDate(ad.expiresAt)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Ad Guidelines */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
            <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2">
              📋 Ad Guidelines
            </h4>
            <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
              <li>• Only Silver and Gold tier users can post ads</li>
              <li>• Gold tier: 1 ad per day</li>
              <li>• Silver tier: 1 ad per 2 days</li>
              <li>• All ads require admin approval</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ServerAdDetails
