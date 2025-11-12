import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import clsx from 'clsx'
import { prisma } from '@/lib/prisma'
import Link from 'next/link'

const categories = [
  { id: 'SCRIPTS', title: 'Scripts & Systems', description: 'Automation, gameplay features, and Lua/XML addons.' },
  { id: 'MAPS', title: 'Maps & Regions', description: 'Complete maps, hunting zones, event arenas, and house packs.' },
  { id: 'TOOLS', title: 'Tools & Utilities', description: 'Dashboards, editors, launchers, and workflow helpers.' },
  { id: 'ENGINES', title: 'Engines & Sources', description: 'Custom engines, forks, and performance patches.' },
  { id: 'TUTORIALS', title: 'Guides & Tutorials', description: 'Written guides, video walkthroughs, and technical docs.' },
  { id: 'ASSETS', title: 'Art & Audio Assets', description: 'Sprites, UI kits, sound packs, and marketing assets.' },
] as const

const tierBadgeStyles: Record<string, string> = {
  NONE: 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200',
  BRONZE: 'bg-bronze/20 text-bronze',
  SILVER: 'bg-silver/20 text-silver',
  GOLD: 'bg-gold/20 text-gold',
}

const userRoles = [
  {
    role: 'Administrator',
    description: 'Oversees the entire community, manages governance, and approves premium submissions.',
  },
  {
    role: 'Moderator',
    description: 'Keeps categories healthy, handles reports, and ensures safe collaboration.',
  },
  {
    role: 'Support',
    description: 'Answers technical questions, assists with setup, and helps with troubleshooting.',
  },
  {
    role: 'Community Friend',
    description: 'Recognized supporters who actively help members and share reliable content.',
  },
  {
    role: 'Developer',
    description: 'Verified creators publishing scripts, systems, engines, and advanced resources.',
  },
  {
    role: 'Member',
    description: 'Registered community member with access to public discussions and downloads.',
  },
]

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

const formatEnumLabel = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

function formatTier(tier: string) {
  return formatEnumLabel(tier)
}

function formatCategory(category: string) {
  const entry = categories.find((cat) => cat.id === category)
  return entry ? entry.title : category
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function ResourcesPage() {
  const session = await getServerSession(authOptions)
  const userTier = session?.user?.donationTier ?? 'NONE'
  const resources = await prisma.resource.findMany({
    where: {
      hidden: false, // Only show non-hidden resources to regular users
    },
    orderBy: [{ category: 'asc' }, { createdAt: 'desc' }],
    include: {
      author: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  })

  const tierLegend = [
    {
      tier: 'Bronze',
      description: 'Unlock all Bronze-tier resources. Any donation tier qualifies as Bronze or higher.',
    },
    {
      tier: 'Silver',
      description: 'Exclusive to Silver & Gold supporters. Advanced systems and premium releases.',
    },
    {
      tier: 'Gold',
      description: 'Top-tier releases crafted with direct collaboration from the community team.',
    },
  ]

  return (
    <div className="container mx-auto px-4 py-16">
      <header className="max-w-4xl mx-auto text-center mb-16 space-y-6">
        <p className="inline-flex items-center px-4 py-2 rounded-full bg-blue-600/10 text-blue-600 dark:text-blue-400 text-sm font-semibold uppercase tracking-wide">
          Resources & Downloads Hub
        </p>
        <h1 className="text-4xl md:text-5xl font-bold leading-tight">
          Premium tools, scripts, and assets for Tibia and game developers
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-300">
          Discover handcrafted resources forged by veteran developers and rising storytellers who are rewriting what Tibia can be.
          Supporters unlock deeper layers of lore, mechanics, and art designed to propel new eras of gameplay.
        </p>
      </header>

      <div className="grid lg:grid-cols-[2fr_1fr] gap-10">
        <section className="space-y-10">
          {categories.map((category) => {
            const items = resources.filter((item) => item.category === category.id)
            if (items.length === 0) {
              return null
            }

            return (
              <div key={category.id} className="space-y-6">
                <div>
                  <h2 className="text-3xl font-bold mb-2">{category.title}</h2>
                  <p className="text-gray-600 dark:text-gray-400">{category.description}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {items.map((item) => {
                    const accessible = hasTierAccess(item.requiredTier, userTier)
                    const locked = !accessible
                    return (
                      <Link
                        key={item.id}
                        href={`/resources/${item.id}`}
                        className="relative overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-xl hover:border-blue-500 dark:hover:border-blue-400 transition-all cursor-pointer block group"
                      >
                        <div className="flex flex-col h-full p-6 space-y-4">
                          <div className="flex items-center justify-between text-sm font-semibold">
                            <span className="uppercase tracking-wide text-gray-500 dark:text-gray-400">
                              {formatCategory(item.category)}
                            </span>
                            <span
                              className={clsx(
                                'px-3 py-1 rounded-full text-xs font-semibold',
                                tierBadgeStyles[item.requiredTier],
                              )}
                            >
                              {item.requiredTier === 'NONE'
                                ? 'Free'
                                : `${formatTier(item.requiredTier)} Tier`}
                            </span>
                          </div>
                          <div>
                            <h3 className="text-2xl font-bold mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{item.title}</h3>
                            <p className="text-gray-600 dark:text-gray-300 line-clamp-2">{item.description}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {item.tags.map((tag) => (
                              <span
                                key={tag}
                                className="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-xs font-medium text-gray-600 dark:text-gray-300"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                          <div className="mt-auto flex items-center justify-between text-sm">
                            <span className="text-gray-500 dark:text-gray-400">
                              By {item.author.name}
                            </span>
                            <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline">
                              View Details →
                            </span>
                          </div>
                        </div>

                        {locked && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-900/80 text-white text-center px-6 rounded-xl">
                            <p className="text-lg font-semibold mb-1">
                              Locked for {formatTier(item.requiredTier)} tier
                            </p>
                            <p className="text-sm text-gray-200">
                              {item.requiredTier === 'BRONZE'
                                ? 'Become a Bronze supporter to unlock this download.'
                                : item.requiredTier === 'SILVER'
                                ? 'Upgrade to Silver or Gold to access premium systems.'
                                : 'Gold members receive exclusive releases and direct developer access.'}
                            </p>
                          </div>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </section>

        <aside className="space-y-8">
          <div className="rounded-xl bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-600 text-white p-6 shadow-lg">
            <h2 className="text-2xl font-bold mb-3">Your Access Level</h2>
            <p className="text-sm text-white/80 mb-4">
              {session?.user
                ? `You are signed in as ${formatEnumLabel(session.user.role)} (${formatEnumLabel(userTier)} tier).`
                : 'Sign in or donate to unlock premium downloads and developer perks.'}
            </p>
            <ul className="space-y-2 text-sm">
              {tierLegend.map((entry) => (
                <li key={entry.tier} className="flex gap-2">
                  <span
                    className={clsx(
                      'mt-1 h-2 w-2 rounded-full',
                      entry.tier === 'Bronze' && 'bg-bronze',
                      entry.tier === 'Silver' && 'bg-silver',
                      entry.tier === 'Gold' && 'bg-gold',
                    )}
                  />
                  <div>
                    <p className="font-semibold">{entry.tier} Tier</p>
                    <p className="text-white/80">{entry.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-6 bg-white dark:bg-gray-900 shadow-sm">
            <h3 className="text-xl font-bold mb-3">Community Roles</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Every contributor is recognized. Roles unlock moderation powers, publishing privileges, and support tools.
            </p>
            <ul className="space-y-4 text-sm">
              {userRoles.map((role) => (
                <li key={role.role}>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{role.role}</p>
                  <p className="text-gray-600 dark:text-gray-400">{role.description}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-dashed border-blue-400 bg-blue-50 dark:border-blue-500 dark:bg-blue-900/20 p-6 text-sm">
            <h3 className="text-xl font-bold text-blue-700 dark:text-blue-300 mb-2">Submit your resource</h3>
            <p className="text-blue-700/80 dark:text-blue-200/80 mb-4">
              Become a verified creator and reach thousands of Tibia visionaries. We highlight daring releases that set new standards for the community.
            </p>
            <Link
              href="/resources/create"
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors"
            >
              Submit Resource
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

