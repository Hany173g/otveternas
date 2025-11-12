import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import BBCodeParser from '@/components/BBCodeParser'
import SafeImage from '@/components/SafeImage'
import AdminControls from '@/components/AdminControls'
import ReactionButtons from '@/components/ReactionButtons'
import ViewTracker from '@/components/ViewTracker'
import PurchaseButton from '@/components/PurchaseButton'
import PaymentHandler from '@/components/PaymentHandler'
import { format } from 'date-fns'
import { Eye, Calendar, User } from 'lucide-react'
import { prisma } from '@/lib/prisma'

interface PageProps {
  params: { id: string }
}

export const dynamic = 'force-dynamic'

async function fetchOffer(id: string) {
  return prisma.marketplaceOffer.findUnique({
    where: { id },
    include: {
      author: {
        select: { id: true, name: true },
      },
    },
  })
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const offer = await fetchOffer(params.id)
  if (!offer) {
    return {
      title: 'Offer Not Found - OTV Community',
    }
  }

  return {
    title: `${offer.title} - Marketplace - OTV Community`,
    description: `View offer: ${offer.title} by ${offer.author.name}`,
  }
}

export default async function OfferPage({ params }: PageProps) {
  const [offer, session] = await Promise.all([
    fetchOffer(params.id),
    getServerSession(authOptions),
  ])

  if (!offer) {
    notFound()
  }

  // View tracking is handled by client-side ViewTracker component

  const isAdmin = session?.user?.role === 'ADMINISTRATOR'
  const isOwner = session?.user?.id === offer.authorId

  // Check if user has purchased this offer
  let isPurchased = false
  if (session?.user?.id && !(offer as any).isFree) {
    const purchase = await (prisma as any).purchase.findFirst({
      where: {
        buyerId: session.user.id,
        offerId: params.id
      }
    })
    isPurchased = !!purchase
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Client-side view tracking */}
      <ViewTracker contentType="marketplace" contentId={params.id} />
      
      <div className="max-w-4xl mx-auto">
        {isAdmin && (
          <AdminControls
            type="offer"
            id={offer.id}
            currentData={{
              title: offer.title,
              thumbnail: offer.thumbnail,
              content: offer.content,
              status: offer.status,
            }}
          />
        )}
        <div className="mb-6">
          <h1 className="text-4xl font-bold mb-4">{offer.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" />
              {offer.author.name}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {format(new Date(offer.createdAt), 'MMMM d, yyyy')}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {offer.views} views
            </span>
          </div>
        </div>

        <div className="mb-6">
          <SafeImage
            src={offer.thumbnail}
            alt={offer.title}
            className="w-full h-auto rounded-lg shadow-lg"
            width={800}
            height={400}
          />
          
          {/* Reaction Buttons - moved under image */}
          <div className="mt-4 flex justify-center">
            <ReactionButtons 
              contentType="marketplace" 
              contentId={offer.id}
            />
          </div>
        </div>

        {/* Purchase Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-2">Get This Item</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {(offer as any).isFree ? 'This item is available for free download.' : 'Purchase to get access to the download link.'}
              </p>
            </div>
            <div className="lg:w-80">
              <PurchaseButton
                offerId={offer.id}
                price={(offer as any).price || 0}
                isFree={(offer as any).isFree}
                isOwner={isOwner}
                isPurchased={isPurchased}
                downloadUrl={(offer as any).downloadUrl}
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold mb-4">Description</h2>
          <BBCodeParser content={offer.content} />
        </div>
      </div>

      {/* Payment Handler for PayPal returns */}
      <PaymentHandler offerId={params.id} />
    </div>
  )
}

