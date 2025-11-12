import { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import CreateThreadForm from '@/components/CreateThreadForm'

interface PageProps {
  params: { categorySlug: string }
}

export const metadata: Metadata = {
  title: 'Create New Thread - Forum - OTV Community',
  description: 'Start a new discussion thread in the OTV Community forum.',
}

export default async function CreateThreadPage({ params }: PageProps) {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  const category = await prisma.forumCategory.findUnique({
    where: { slug: params.categorySlug },
  })

  if (!category) {
    notFound()
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Create New Thread</h1>
        <p className="text-gray-600 dark:text-gray-400">
          In category: <span className="font-semibold">{category.title}</span>
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <CreateThreadForm categoryId={category.id} categorySlug={category.slug} />
      </div>
    </div>
  )
}

