import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import PurchasesClient from '@/components/PurchasesClient'

export const metadata: Metadata = {
  title: 'My Purchases - OTV Community',
  description: 'Your purchased items and downloads',
}

async function getUserPurchases(userId: string) {
  const purchases = await (prisma as any).purchase.findMany({
    where: { buyerId: userId },
    include: {
      offer: {
        include: {
          author: {
            select: { id: true, name: true }
          }
        }
      }
    },
    orderBy: { createdAt: 'desc' }
  })

  return purchases.map((purchase: any) => ({
    id: purchase.id,
    amount: purchase.amount,
    purchasedAt: purchase.createdAt.toISOString(),
    offer: {
      id: purchase.offer.id,
      title: purchase.offer.title,
      thumbnail: purchase.offer.thumbnail,
      downloadUrl: purchase.offer.downloadUrl,
      author: {
        id: purchase.offer.author.id,
        name: purchase.offer.author.name
      }
    }
  }))
}

export default async function PurchasesPage() {
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/auth/login?callbackUrl=/purchases')
  }

  const purchases = await getUserPurchases(session.user!.id)

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">My Purchases</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Access your purchased items and downloads
          </p>
        </div>

        <PurchasesClient initialPurchases={purchases} />
      </div>
    </div>
  )
}
