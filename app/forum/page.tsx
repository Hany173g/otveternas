import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { MessageCircle, Eye, Lock, Pin } from 'lucide-react'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Forum - OTV Community',
  description: 'Join discussions about Tibia development, world building, mechanics, and community operations.',
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function ForumPage() {
  const session = await getServerSession(authOptions)

  const categories = await prisma.forumCategory.findMany({
    include: {
      threads: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
            },
          },
          posts: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              author: {
                select: {
                  name: true,
                },
              },
            },
          },
          _count: {
            select: {
              posts: true,
            },
          },
        },
        orderBy: [
          { pinned: 'desc' },
          { updatedAt: 'desc' },
        ],
        take: 5,
      },
    },
    orderBy: { order: 'asc' },
  })

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Forum</h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg">
          Discuss world building, mechanics, systems, and community operations with fellow developers.
        </p>
      </div>

      {categories.length === 0 ? (
        <div className="text-center py-16">
          <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-400" />
          <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-gray-200">
            Forum Coming Soon!
          </h2>
          <p className="text-gray-600 dark:text-gray-400 text-lg mb-4">
            We're setting up the forum categories and discussions.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Check back soon for exciting discussions about Tibia development, world building, and community operations!
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {categories.map((category) => (
            <div key={category.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-2xl font-bold mb-2">{category.title}</h2>
              <p className="text-gray-600 dark:text-gray-400">{category.description}</p>
            </div>

            {category.threads.length === 0 ? (
              <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No threads yet. Be the first to start a discussion!</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {category.threads.map((thread) => {
                  const lastPost = thread.posts[0]
                  const postCount = thread._count.posts

                  return (
                    <Link
                      key={thread.id}
                      href={`/forum/${category.slug}/${thread.slug}`}
                      className="block p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            {thread.pinned && (
                              <Pin className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                            )}
                            {thread.locked && (
                              <Lock className="w-4 h-4 text-gray-500" />
                            )}
                            <h3 className="text-lg font-semibold truncate">{thread.title}</h3>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <span>By {thread.author.name}</span>
                            <span>{postCount} {postCount === 1 ? 'reply' : 'replies'}</span>
                            <span>{thread.views} views</span>
                          </div>
                        </div>
                        {lastPost && (
                          <div className="text-right text-sm text-gray-500 dark:text-gray-400 min-w-[120px]">
                            <p className="font-semibold">{lastPost.author.name}</p>
                            <p>{format(new Date(lastPost.createdAt), 'MMM d, yyyy')}</p>
                          </div>
                        )}
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}

            {session && (
              <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                <Link
                  href={`/forum/${category.slug}/new`}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold"
                >
                  <MessageCircle className="w-4 h-4" />
                  New Thread
                </Link>
              </div>
            )}
          </div>
        ))}
        </div>
      )}
    </div>
  )
}

