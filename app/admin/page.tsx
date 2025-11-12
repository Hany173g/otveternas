import { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '@/lib/auth'
import AdminDashboardClient from '@/components/AdminDashboardClient'
import { prisma } from '@/lib/prisma'

export const metadata: Metadata = {
  title: 'Admin Dashboard - OTV Community',
  description: 'Admin dashboard for managing users, posts, and content scheduling',
}

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions)
  
  if (!session?.user) {
    redirect('/auth/login')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  })

  if (!user || user.role !== 'ADMINISTRATOR') {
    redirect('/')
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-4">Admin Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg">
          Manage users, posts, content scheduling, and view statistics
        </p>
      </div>

      <AdminDashboardClient />
    </div>
  )
}

