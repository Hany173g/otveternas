import { Metadata } from 'next'
import DonateClient from '@/components/DonateClient'
import { prisma } from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

export const metadata: Metadata = {
  title: 'Donate - Support OTV Community',
  description: 'Support the OTV Community with Bronze, Silver, or Gold tier donations. Help us reach our objectives and improve the platform.',
  keywords: 'donate, support, OTV community, bronze tier, silver tier, gold tier, donations, community support',
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function DonatePage() {
  const objectives = await prisma.donationObjective.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { createdAt: 'asc' },
  })

  const totalDonationsResult = await prisma.donation.aggregate({
    _sum: { amount: true },
  })

  const totalDonations = totalDonationsResult._sum.amount ?? 0

  const serializedObjectives = objectives.map((objective) => ({
    id: objective.id,
    title: objective.title,
    description: objective.description,
    developer: objective.developer,
    system: objective.system,
    targetAmount: objective.targetAmount,
    currentAmount: objective.currentAmount,
    status: objective.status,
    createdAt: objective.createdAt.toISOString(),
    updatedAt: objective.updatedAt.toISOString(),
  }))

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold mb-4">Support OTV Community</h1>
        <p className="text-gray-600 dark:text-gray-400 text-lg max-w-3xl mx-auto">
          Your donations help us maintain and improve the platform. Choose from Bronze, Silver, or Gold tiers and help us reach our objectives.
        </p>
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg inline-block">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            Total Donations: <span className="font-bold text-lg">${totalDonations.toLocaleString('en-US')}</span>
          </p>
        </div>
      </div>

      <DonateClient objectives={serializedObjectives} />
    </div>
  )
}

