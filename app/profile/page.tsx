import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { format } from 'date-fns'

export const metadata: Metadata = {
  title: 'Your Profile - OTV Community',
  description: 'Review your role, supporter tier, recent donations, and projects that are reshaping Tibia.',
}

async function getProfileData(userId: string) {
  const [user, donations] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        role: true,
        donationTier: true,
        createdAt: true,
        offers: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
          },
        },
        serverAds: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.donation.findMany({
      where: { donorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        amount: true,
        tier: true,
        createdAt: true,
        objective: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    }),
  ])

  return { user, donations }
}

export default async function ProfilePage() {
  const session = await getServerSession(authOptions)

  if (!session?.user) {
    redirect('/auth/login')
  }

  const { user, donations } = await getProfileData(session.user.id)

  if (!user) {
    redirect('/')
  }

  const formatEnumLabel = (value: string) =>
    value
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')

  return (
    <div className="container mx-auto px-4 py-12 space-y-10">
      <section className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p className="uppercase text-sm font-semibold text-blue-600 dark:text-blue-400 tracking-widest mb-2">
              Veteran Profile
            </p>
            <h1 className="text-4xl font-bold mb-2 text-gray-900 dark:text-gray-50">{user.name}</h1>
            <p className="text-gray-600 dark:text-gray-300">{user.email}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              Joined {format(new Date(user.createdAt), 'MMMM d, yyyy')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-blue-600 text-white p-4 shadow-lg">
              <p className="text-sm uppercase tracking-wide text-blue-100">Role</p>
              <p className="text-2xl font-semibold">{formatEnumLabel(user.role)}</p>
            </div>
            <div className="rounded-xl bg-amber-500 text-white p-4 shadow-lg">
              <p className="text-sm uppercase tracking-wide text-amber-100">Supporter Tier</p>
              <p className="text-2xl font-semibold">{formatEnumLabel(user.donationTier)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid lg:grid-cols-[2fr_1fr] gap-8">
        <div className="space-y-8">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg p-6">
            <h2 className="text-2xl font-bold mb-4">Recent Contributions</h2>
            {donations.length === 0 ? (
              <p className="text-gray-600 dark:text-gray-400">You haven’t fueled any objectives yet. Ready when you are.</p>
            ) : (
              <ul className="space-y-4">
                {donations.map((donation) => (
                  <li
                    key={donation.id}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border border-gray-200 dark:border-gray-800 rounded-xl p-4"
                  >
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">
                        ${donation.amount.toLocaleString()} • {formatEnumLabel(donation.tier)} Tier
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        {donation.objective ? `Backed: ${donation.objective.title}` : 'Free-form contribution'}
                      </p>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {format(new Date(donation.createdAt), 'MMM d, yyyy')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg p-6">
              <h3 className="text-xl font-bold mb-3">Marketplace Builds</h3>
              {user.offers.length === 0 ? (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Publish your first commission or system through the marketplace.
                </p>
              ) : (
                <ul className="space-y-3">
                  {user.offers.map((offer) => (
                    <li key={offer.id} className="border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2">
                      <p className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-1">{offer.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {format(new Date(offer.createdAt), 'MMM d, yyyy')} • {formatEnumLabel(offer.status)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg p-6">
              <h3 className="text-xl font-bold mb-3">Server Spotlights</h3>
              {user.serverAds.length === 0 ? (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showcase your world to adventurers ready for something new.
                </p>
              ) : (
                <ul className="space-y-3">
                  {user.serverAds.map((ad) => (
                    <li key={ad.id} className="border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2">
                      <p className="font-semibold text-gray-900 dark:text-gray-100 line-clamp-1">{ad.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {format(new Date(ad.createdAt), 'MMM d, yyyy')} • {formatEnumLabel(ad.status)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white p-6 shadow-xl">
            <h3 className="text-xl font-bold mb-2">Next Steps</h3>
            <p className="text-sm text-white/80">
              Keep pushing the evolution—collaborate on a new system, mentor a newcomer, or ignite an objective.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-lg p-6 text-sm space-y-3">
            <p className="font-semibold text-gray-900 dark:text-gray-100">Need adjustments?</p>
            <p className="text-gray-600 dark:text-gray-400">
              Reach out to Support or ping the community team if you need role updates, tier transfers, or project spotlights.
            </p>
          </div>
        </aside>
      </section>
    </div>
  )
}
