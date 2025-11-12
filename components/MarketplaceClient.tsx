'use client'

import { useState, useMemo, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Plus, Search, Eye, Calendar, ThumbsUp, ArrowUpDown } from 'lucide-react'
import toast from 'react-hot-toast'
import BBCodeParser from './BBCodeParser'
import CreateOfferModal from './CreateOfferModal'
import { format } from 'date-fns'

interface MarketplaceOffer {
  id: string
  userId: string
  userName: string
  title: string
  thumbnail: string
  content: string
  createdAt: Date | string
  updatedAt: Date | string
  views: number
  status: string
  scheduledAt?: Date | string
  expiresAt?: Date | string
  likes: number
  dislikes: number
  score: number
  // 💰 Pricing fields
  isFree: boolean
  price?: number
}

interface MarketplaceClientProps {
  initialOffers: MarketplaceOffer[]
}

export default function MarketplaceClient({ initialOffers }: MarketplaceClientProps) {
  const { data: sessionData } = useSession()
  const [offers, setOffers] = useState<MarketplaceOffer[]>(initialOffers)
  const [searchQuery, setSearchQuery] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'views' | 'likes'>('likes')
  
  // 💰 Pricing filters
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all')
  const [minPrice, setMinPrice] = useState<number>(0)
  const [maxPrice, setMaxPrice] = useState<number>(500)


  const filteredOffers = useMemo(() => {
    return offers
      .filter((offer) => {
        // Text search filter
        const matchesSearch = offer.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          offer.userName.toLowerCase().includes(searchQuery.toLowerCase())
        
        // Price filter
        let matchesPrice = true
        if (priceFilter === 'free') {
          matchesPrice = offer.isFree
        } else if (priceFilter === 'paid') {
          matchesPrice = !offer.isFree && offer.price !== undefined && 
            offer.price >= minPrice && offer.price <= maxPrice
        }
        
        return matchesSearch && matchesPrice
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'likes':
            return b.likes - a.likes // Sort by likes count
          case 'popular':
            return b.score - a.score // Sort by likes - dislikes
          case 'views':
            return b.views - a.views
          case 'newest':
          default:
            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        }
      })
  }, [offers, searchQuery, sortBy, priceFilter, minPrice, maxPrice])

  const handleCreateOffer = async (title: string, thumbnail: string, content: string, downloadUrl: string, isFree: boolean, price?: number) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/marketplace/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, thumbnail, content, downloadUrl, isFree, price }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create offer')
        return
      }

      toast.success('Offer created successfully!')
      setIsCreateModalOpen(false)
      
      // Refresh the page to show new offer
      window.location.reload()
    } catch (error) {
      toast.error('Network error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <div className="mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-col md:flex-row gap-4 flex-1">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search offers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-gray-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular' | 'views' | 'likes')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="likes">Most Liked</option>
              <option value="newest">Newest</option>
              <option value="popular">Most Popular</option>
              <option value="views">Most Viewed</option>
            </select>
          </div>

          {/* 💰 Price Filter */}
          <div className="flex items-center gap-2">
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as 'all' | 'free' | 'paid')}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Items</option>
              <option value="free">🆓 Free Only</option>
              <option value="paid">💰 Paid Only</option>
            </select>
          </div>

          {/* Price Range (only show when paid filter is selected) */}
          {priceFilter === 'paid' && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">$</span>
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(Number(e.target.value) || 0)}
                className="w-20 px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
              <span className="text-gray-500">-</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value) || 500)}
                className="w-20 px-2 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>
          )}
        </div>

        {sessionData ? (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Offer
          </button>
        ) : (
          <div className="text-sm text-gray-500">
            Please login to create offers
          </div>
        )}
      </div>

      {!sessionData && (
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-blue-800 dark:text-blue-200">
            <Link href="/auth/login" className="underline font-semibold">Login</Link> or{' '}
            <Link href="/auth/register" className="underline font-semibold">Register</Link> to create your own offers
          </p>
        </div>
      )}

      {filteredOffers.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
            {searchQuery ? 'No offers found matching your search.' : 'No offers available yet.'}
          </p>
          {sessionData && !searchQuery && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Create First Offer
            </button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOffers.map((offer) => (
            <Link
              key={offer.id}
              href={`/marketplace/${offer.id}`}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow overflow-hidden"
            >
              <div className="relative h-48 bg-gray-200 dark:bg-gray-700">
                <img
                  src={offer.thumbnail}
                  alt={offer.title}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.src = 'https://via.placeholder.com/400x300?text=No+Image'
                  }}
                />
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-xl font-bold line-clamp-2 flex-1">{offer.title}</h3>
                  {/* 💰 Price Badge */}
                  <div className="ml-2 flex-shrink-0">
                    {offer.isFree ? (
                      <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs font-semibold rounded-full">
                        🆓 FREE
                      </span>
                    ) : (
                      <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded-full">
                        💰 ${offer.price}
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-3">
                  <span className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    {offer.views}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp className="w-4 h-4 text-green-500" />
                    {offer.likes}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {format(new Date(offer.createdAt), 'MMM d, yyyy')}
                  </span>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">By {offer.userName}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <CreateOfferModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateOffer}
        isLoading={isLoading}
      />
    </>
  )
}

