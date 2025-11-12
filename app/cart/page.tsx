import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import CartClient from '@/components/CartClient'

export const metadata: Metadata = {
  title: 'Shopping Cart - OTV Community',
  description: 'Your shopping cart items',
}

export default async function CartPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login?callbackUrl=/cart')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Shopping Cart</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Review your items before checkout
          </p>
        </div>

        <CartClient />
      </div>
    </div>
  )
}
