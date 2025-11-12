'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import SafeImage from './SafeImage'
import { Trash2, ShoppingBag, CreditCard, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'

interface CartItem {
  id: string
  addedAt: string
  offer: {
    id: string
    title: string
    thumbnail: string
    price: number
    isFree: boolean
    author: {
      id: string
      name: string
    }
  }
}

export default function CartClient() {
  const { data: session } = useSession()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (session) {
      fetchCartItems()
    }
  }, [session])

  const fetchCartItems = async () => {
    try {
      const response = await fetch('/api/cart')
      const data = await response.json()
      
      if (response.ok) {
        setCartItems(data.items)
      } else {
        toast.error(data.error || 'Failed to load cart')
      }
    } catch (error) {
      toast.error('Network error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const removeFromCart = async (offerId: string) => {
    try {
      const response = await fetch(`/api/cart?offerId=${offerId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        setCartItems(items => items.filter(item => item.offer.id !== offerId))
        toast.success('Item removed from cart')
      } else {
        const data = await response.json()
        toast.error(data.error || 'Failed to remove item')
      }
    } catch (error) {
      toast.error('Network error occurred')
    }
  }

  const purchaseItem = async (offerId: string) => {
    setIsProcessing(true)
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
      setIsProcessing(false)
    }
  }

  const totalAmount = cartItems.reduce((sum, item) => sum + item.offer.price, 0)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (cartItems.length === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-gray-600 dark:text-gray-400 mb-2">
          Your cart is empty
        </h2>
        <p className="text-gray-500 mb-6">
          Browse the marketplace to find amazing items
        </p>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Browse Marketplace
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cart Items */}
      <div className="space-y-4">
        {cartItems.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6"
          >
            <div className="flex flex-col md:flex-row gap-4">
              {/* Item Image */}
              <div className="md:w-32 md:h-32 flex-shrink-0">
                <SafeImage
                  src={item.offer.thumbnail}
                  alt={item.offer.title}
                  className="w-full h-32 object-cover rounded-lg"
                  width={128}
                  height={128}
                />
              </div>

              {/* Item Details */}
              <div className="flex-1">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div>
                    <Link
                      href={`/marketplace/${item.offer.id}`}
                      className="text-xl font-semibold hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      {item.offer.title}
                    </Link>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                      by {item.offer.author.name}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">
                      Added {new Date(item.addedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-col md:items-end gap-3">
                    <div className="text-2xl font-bold text-blue-600">
                      ${item.offer.price}
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => purchaseItem(item.offer.id)}
                        disabled={isProcessing}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <CreditCard className="w-4 h-4" />
                        {isProcessing ? 'Processing...' : 'Buy Now'}
                      </button>
                      
                      <button
                        onClick={() => removeFromCart(item.offer.id)}
                        className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Cart Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h3 className="text-xl font-semibold mb-2">Cart Summary</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {cartItems.length} item{cartItems.length !== 1 ? 's' : ''} in your cart
            </p>
          </div>
          
          <div className="text-right">
            <div className="text-sm text-gray-500 mb-1">Total Amount</div>
            <div className="text-3xl font-bold text-blue-600">
              ${totalAmount.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Continue Shopping */}
      <div className="text-center">
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
        >
          <ArrowRight className="w-4 h-4 rotate-180" />
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}
