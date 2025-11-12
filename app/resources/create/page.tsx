import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import CreateResourceForm from '@/components/CreateResourceForm'

export const metadata: Metadata = {
  title: 'Submit Resource - OTV Community',
  description: 'Share your scripts, tools, maps, and resources with the Tibia development community.',
}

export default async function CreateResourcePage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="mb-8 text-center space-y-3">
        <p className="inline-flex items-center px-4 py-1 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-widest">
          Resource Submission
        </p>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-50">Submit a Resource</h1>
        <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Share your scripts, tools, maps, engines, tutorials, or assets with the community. Help reshape Tibia development.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl p-8">
        <CreateResourceForm />
      </div>
    </div>
  )
}

