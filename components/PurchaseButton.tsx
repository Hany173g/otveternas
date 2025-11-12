'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { ShoppingCart, CreditCard, Download } from 'lucide-react'
import toast from 'react-hot-toast'

interface PurchaseButtonProps {
  offerId: string
  price: number
  isFree: boolean
  isOwner: boolean
  isPurchased: boolean
  downloadUrl?: string
  onPurchaseComplete?: () => void
}

export default function PurchaseButton({ 
  offerId, 
  price, 
  isFree, 
  isOwner, 
  isPurchased, 
  downloadUrl,
  onPurchaseComplete 
}: PurchaseButtonProps) {
  const { data: session } = useSession()
  const [isLoading, setIsLoading] = useState(false)
  const [isAddingToCart, setIsAddingToCart] = useState(false)

  // If it's free, show download button
  if (isFree && downloadUrl) {
    return (
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
      >
        <Download className="w-5 h-5" />
        Free Download
      </a>
    )
  }

  // If user owns this offer
  if (isOwner) {
    return (
      <div className="inline-flex items-center gap-2 px-6 py-3 bg-gray-500 text-white rounded-lg cursor-not-allowed font-semibold">
        Your Offer
      </div>
    )
  }

  // If already purchased, show download button
  if (isPurchased && downloadUrl) {
    return (
      <a
        href={downloadUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
      >
        <Download className="w-5 h-5" />
        Download (Purchased)
      </a>
    )
  }

  // If not logged in
  if (!session) {
    return (
      <div className="space-y-2">
        <div className="text-2xl font-bold text-blue-600">${price}</div>
        <div className="text-sm text-gray-500">
          Please login to purchase
        </div>
      </div>
    )
  }

  const handlePurchase = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/marketplace/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ offerId }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create purchase')
        return
      }

      // Redirect to PayPal
      if (result.approvalUrl) {
        window.location.href = result.approvalUrl
      }

    } catch (error) {
      toast.error('Network error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddToCart = async () => {
    setIsAddingToCart(true)
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ offerId }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to add to cart')
        return
      }

      toast.success('Added to cart!')

    } catch (error) {
      toast.error('Network error occurred')
    } finally {
      setIsAddingToCart(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="text-3xl font-bold text-blue-600">${price}</div>
      
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Buy Now Button */}
        <button
          onClick={handlePurchase}
          disabled={isLoading}
          className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <CreditCard className="w-5 h-5" />
          {isLoading ? 'Processing...' : 'Buy Now'}
        </button>

        {/* Add to Cart Button */}
        <button
          onClick={handleAddToCart}
          disabled={isAddingToCart}
          className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingCart className="w-5 h-5" />
          {isAddingToCart ? 'Adding...' : 'Add to Cart'}
        </button>
      </div>
    </div>
  )
}
