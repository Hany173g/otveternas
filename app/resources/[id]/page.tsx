import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { Eye, Calendar, User, Download, Lock, Tag } from 'lucide-react'
import Link from 'next/link'
import BBCodeParser from '@/components/BBCodeParser'
import AdminControls from '@/components/AdminControls'

interface PageProps {
  params: { id: string }
}

const tierRank: Record<string, number> = {
  NONE: 0,
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
}

function hasTierAccess(requiredTier: string, userTier: string) {
  const requiredRank = tierRank[requiredTier] ?? 0
  const userRank = tierRank[userTier] ?? 0
  return userRank >= requiredRank
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resource = await prisma.resource.findUnique({
    where: { id: params.id },
    include: { author: { select: { name: true } } },
  })

  if (!resource) {
    return {
      title: 'Resource Not Found - OTV Community',
    }
  }

  return {
    title: `${resource.title} - Resources - OTV Community`,
    description: resource.description,
  }
}

export const dynamic = 'force-dynamic'

export default async function ResourceDetailPage({ params }: PageProps) {
  const session = await getServerSession(authOptions)
  const userTier = (session?.user?.donationTier as string) ?? 'NONE'
  const isAdmin = session?.user?.role === 'ADMINISTRATOR'

  const resource = await prisma.resource.findUnique({
    where: { id: params.id },
    include: {
      author: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  if (!resource) {
    notFound()
  }

  // Hide resource from non-admins if it's hidden
  if (resource.hidden && !isAdmin) {
    notFound()
  }

  // Increment views
  await prisma.resource.update({
    where: { id: params.id },
    data: { views: { increment: 1 } },
  })

  const accessible = hasTierAccess(resource.requiredTier, userTier)
  const locked = !accessible

  const formatEnumLabel = (value: string) =>
    value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {isAdmin && (
          <AdminControls
            type="resource"
            id={resource.id}
            currentData={{
              title: resource.title,
              description: resource.description,
              category: resource.category,
              downloadUrl: resource.downloadUrl,
              requiredTier: resource.requiredTier,
              tags: resource.tags,
              hidden: resource.hidden,
            } as any}
          />
        )}
        <div className="mb-6">
          <Link
            href="/resources"
            className="text-blue-600 dark:text-blue-400 hover:underline mb-4 inline-block"
          >
            ← Back to Resources
          </Link>
          <h1 className="text-4xl font-bold mb-4">{resource.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" />
              {resource.author.name}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {format(new Date(resource.createdAt), 'MMMM d, yyyy')}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {resource.views + 1} views
            </span>
            <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold">
              {formatEnumLabel(resource.category)}
            </span>
            {resource.requiredTier !== 'NONE' && (
              <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 text-xs font-semibold">
                {formatEnumLabel(resource.requiredTier)} Tier
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-4">Description</h2>
          <div className="prose dark:prose-invert max-w-none">
            <BBCodeParser content={resource.description} />
          </div>
        </div>

        {resource.tags.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
            <h3 className="text-xl font-bold mb-3 flex items-center gap-2">
              <Tag className="w-5 h-5" />
              Tags
            </h3>
            <div className="flex flex-wrap gap-2">
              {resource.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">Download</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {locked
                  ? `This resource requires ${formatEnumLabel(resource.requiredTier)} tier access.`
                  : 'Click the button below to download this resource.'}
              </p>
            </div>
            {locked ? (
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <Lock className="w-6 h-6" />
                <span className="font-semibold">Locked</span>
              </div>
            ) : (
              <a
                href={resource.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              >
                <Download className="w-5 h-5" />
                Download
              </a>
            )}
          </div>
        </div>

        {locked && (
          <div className="mt-6 p-6 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <p className="text-amber-800 dark:text-amber-200">
              <strong>Upgrade Required:</strong> This resource is available to {formatEnumLabel(resource.requiredTier)} tier supporters and above.{' '}
              <Link href="/donate" className="underline font-semibold">
                Support the community
              </Link>{' '}
              to unlock access.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

