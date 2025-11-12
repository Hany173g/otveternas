import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import CreateServerAdForm from '@/components/CreateServerAdForm'

export const metadata: Metadata = {
  title: 'Create Server Ad - OTV Community',
  description: 'Pitch your world to the community and rally players for the next era of Tibia.',
}

export default async function CreateServerAdPage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  return (
    <div className="container mx-auto px-4 py-12 max-w-4xl">
      <div className="mb-8 text-center space-y-3">
        <p className="inline-flex items-center px-4 py-1 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-semibold uppercase tracking-widest">
          Server Spotlight Submission
        </p>
        <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-50">Create a Server Ad</h1>
        <p className="text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
          Share your world’s identity, mechanics, and launch cadence. Our moderators will review and activate ads that push Tibia experiences forward.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl p-8">
        <CreateServerAdForm />
      </div>
    </div>
  )
}
