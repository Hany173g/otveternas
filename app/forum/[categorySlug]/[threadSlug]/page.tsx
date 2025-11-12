import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'
import { Eye, Calendar, User, Lock, Pin, MessageCircle } from 'lucide-react'
import Link from 'next/link'
import BBCodeParser from '@/components/BBCodeParser'
import ReplyForm from '@/components/ReplyForm'
import AdminControls from '@/components/AdminControls'

interface PageProps {
  params: { categorySlug: string; threadSlug: string }
}

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const thread = await prisma.forumThread.findUnique({
    where: { slug: params.threadSlug },
    include: { author: { select: { name: true } }, category: { select: { title: true } } },
  })

  if (!thread) {
    return {
      title: 'Thread Not Found - OTV Community',
    }
  }

  return {
    title: `${thread.title} - ${thread.category.title} - Forum - OTV Community`,
    description: thread.content.substring(0, 160),
  }
}

export default async function ForumThreadPage({ params }: PageProps) {
  const session = await getServerSession(authOptions)
  const isAdmin = session?.user?.role === 'ADMINISTRATOR'

  const thread = await prisma.forumThread.findUnique({
    where: { slug: params.threadSlug },
    include: {
      author: {
        select: {
          id: true,
          name: true,
        },
      },
      category: {
        select: {
          id: true,
          title: true,
          slug: true,
        },
      },
      posts: {
        include: {
          author: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!thread || thread.category.slug !== params.categorySlug) {
    notFound()
  }

  // Increment views
  await prisma.forumThread.update({
    where: { id: thread.id },
    data: { views: { increment: 1 } },
  })

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {isAdmin && (
          <AdminControls
            type="thread"
            id={thread.id}
            currentData={{
              title: thread.title,
              content: thread.content,
              locked: thread.locked,
              pinned: thread.pinned,
            }}
          />
        )}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
            <Link href="/forum" className="hover:text-blue-600 dark:hover:text-blue-400">
              Forum
            </Link>
            <span>/</span>
            <Link
              href={`/forum/${thread.category.slug}`}
              className="hover:text-blue-600 dark:hover:text-blue-400"
            >
              {thread.category.title}
            </Link>
            <span>/</span>
            <span className="text-gray-900 dark:text-gray-100">{thread.title}</span>
          </div>

          <div className="flex items-start gap-4 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                {thread.pinned && (
                  <Pin className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                )}
                {thread.locked && (
                  <Lock className="w-5 h-5 text-gray-500" />
                )}
                <h1 className="text-4xl font-bold">{thread.title}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <User className="w-4 h-4" />
                  {thread.author.name}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(thread.createdAt), 'MMMM d, yyyy')}
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {thread.views + 1} views
                </span>
                <span className="flex items-center gap-1">
                  <MessageCircle className="w-4 h-4" />
                  {thread.posts.length} {thread.posts.length === 1 ? 'reply' : 'replies'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Original Post */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-6">
          <div className="flex items-start gap-4 mb-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold">
                {thread.author.name.charAt(0).toUpperCase()}
              </div>
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-lg">{thread.author.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {format(new Date(thread.createdAt), 'MMMM d, yyyy HH:mm')}
                  </p>
                </div>
                <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-semibold rounded-full">
                  Original Post
                </span>
              </div>
              <div className="prose dark:prose-invert max-w-none">
                <BBCodeParser content={thread.content} />
              </div>
            </div>
          </div>
        </div>

        {/* Replies */}
        {thread.posts.length > 0 && (
          <div className="space-y-6 mb-6">
            <h2 className="text-2xl font-bold mb-4">
              Replies ({thread.posts.length})
            </h2>
            {thread.posts.map((post) => (
              <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gray-600 text-white flex items-center justify-center font-bold">
                      {post.author.name.charAt(0).toUpperCase()}
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-lg">{post.author.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {format(new Date(post.createdAt), 'MMMM d, yyyy HH:mm')}
                        </p>
                      </div>
                    </div>
                    <div className="prose dark:prose-invert max-w-none">
                      <BBCodeParser content={post.content} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reply Form */}
        {session && !thread.locked && (
          <ReplyForm threadId={thread.id} categorySlug={thread.category.slug} threadSlug={thread.slug} />
        )}

        {thread.locked && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 text-center">
            <Lock className="w-6 h-6 mx-auto mb-2 text-yellow-600 dark:text-yellow-400" />
            <p className="text-yellow-800 dark:text-yellow-200 font-semibold">
              This thread is locked. No new replies can be posted.
            </p>
          </div>
        )}

        {!session && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 text-center">
            <p className="text-blue-800 dark:text-blue-200">
              Please <Link href="/auth/login" className="underline font-semibold">login</Link> to post a reply.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

