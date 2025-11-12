'use client'

import { useState } from 'react'
import Link from 'next/link'
import SafeImage from './SafeImage'
import { Download, ShoppingBag, ArrowRight, Calendar, DollarSign } from 'lucide-react'

interface Purchase {
  id: string
  amount: number
  purchasedAt: string
  offer: {
    id: string
    title: string
    thumbnail: string
    downloadUrl?: string
    author: {
      id: string
      name: string
    }
  }
}

interface PurchasesClientProps {
  initialPurchases: Purchase[]
}

export default function PurchasesClient({ initialPurchases }: PurchasesClientProps) {
  const [purchases] = useState<Purchase[]>(initialPurchases)

  if (purchases.length === 0) {
    return (
      <div className="text-center py-12">
        <ShoppingBag className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-semibold text-gray-600 dark:text-gray-400 mb-2">
          No purchases yet
        </h2>
        <p className="text-gray-500 mb-6">
          Start shopping to see your purchased items here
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

  const totalSpent = purchases.reduce((sum, purchase) => sum + purchase.amount, 0)

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <ShoppingBag className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <div className="text-2xl font-bold">{purchases.length}</div>
              <div className="text-gray-600 dark:text-gray-400">Items Purchased</div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold">${totalSpent.toFixed(2)}</div>
              <div className="text-gray-600 dark:text-gray-400">Total Spent</div>
            </div>
          </div>
        </div>
      </div>

      {/* Purchases List */}
      <div className="space-y-4">
        {purchases.map((purchase) => (
          <div
            key={purchase.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6"
          >
            <div className="flex flex-col md:flex-row gap-4">
              {/* Item Image */}
              <div className="md:w-32 md:h-32 flex-shrink-0">
                <SafeImage
                  src={purchase.offer.thumbnail}
                  alt={purchase.offer.title}
                  className="w-full h-32 object-cover rounded-lg"
                  width={128}
                  height={128}
                />
              </div>

              {/* Item Details */}
              <div className="flex-1">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                  <div className="flex-1">
                    <Link
                      href={`/marketplace/${purchase.offer.id}`}
                      className="text-xl font-semibold hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      {purchase.offer.title}
                    </Link>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                      by {purchase.offer.author.name}
                    </p>
                    
                    <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Purchased {new Date(purchase.purchasedAt).toLocaleDateString()}
                      </div>
                      <div className="flex items-center gap-1">
                        <DollarSign className="w-4 h-4" />
                        ${purchase.amount}
                      </div>
                    </div>
                  </div>

                  {/* Download Button */}
                  <div className="flex flex-col items-end gap-3">
                    {purchase.offer.downloadUrl ? (
                      <a
                        href={purchase.offer.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
                      >
                        <Download className="w-5 h-5" />
                        Download
                      </a>
                    ) : (
                      <div className="px-6 py-3 bg-gray-400 text-white rounded-lg cursor-not-allowed font-semibold">
                        No Download Available
                      </div>
                    )}
                    
                    <Link
                      href={`/marketplace/${purchase.offer.id}`}
                      className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Continue Shopping */}
      <div className="text-center pt-6">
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
