import { hash } from 'bcryptjs'
import { Prisma, ResourceCategory, DonationTier } from '@prisma/client'
import { prisma } from '../lib/prisma'

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

async function main() {
  const sampleUsers = [
    {
      email: 'admin@otv.dev',
      name: 'Admin User',
      role: 'ADMINISTRATOR' as const,
      donationTier: 'GOLD' as const,
      password: 'admin123',
    },
    {
      email: 'friend@otv.dev',
      name: 'Community Friend',
      role: 'COMMUNITY_FRIEND' as const,
      donationTier: 'SILVER' as const,
      password: 'friend123',
    },
    {
      email: 'developer@otv.dev',
      name: 'Developer',
      role: 'DEVELOPER' as const,
      donationTier: 'GOLD' as const,
      password: 'developer123',
    },
    {
      email: 'support@otv.dev',
      name: 'Support',
      role: 'SUPPORT' as const,
      donationTier: 'BRONZE' as const,
      password: 'support123',
    },
    {
      email: 'member@otv.dev',
      name: 'Member',
      role: 'MEMBER' as const,
      donationTier: 'NONE' as const,
      password: 'member123',
    },
    {
      email: 'moderator@otv.dev',
      name: 'Moderator',
      role: 'MODERATOR' as const,
      donationTier: 'SILVER' as const,
      password: 'moderator123',
    },
  ]

  for (const user of sampleUsers) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
        role: user.role,
        donationTier: user.donationTier,
      },
      create: {
        email: user.email,
        name: user.name,
        passwordHash: await hash(user.password, 10),
        role: user.role,
        donationTier: user.donationTier,
      },
    })
  }

  const userRecords = await prisma.user.findMany({
    where: {
      email: {
        in: sampleUsers.map((user) => user.email),
      },
    },
    select: {
      email: true,
      id: true,
    },
  })

  const userIdByEmail = userRecords.reduce<Record<string, string>>((acc, user) => {
    acc[user.email] = user.id
    return acc
  }, {})

  await prisma.donationObjective.upsert({
    where: { id: 'default-objective' },
    update: {},
    create: {
      id: 'default-objective',
      title: 'New Development Server',
      description:
        'Help us purchase a new development server to improve our infrastructure and support more developers.',
      developer: 'OTV Development Team',
      system: 'Dedicated Server (Intel Xeon, 64GB RAM, 1TB SSD)',
      targetAmount: 5000,
      currentAmount: 0,
      status: 'ACTIVE',
    },
  })

  const existingResources = await prisma.resource.count()
  if (existingResources === 0) {
    const resourceSeedConfig = [
      {
        title: 'Tibia OT Server Starter Pack',
        description:
          'Complete starter kit with map files, NPC scripts, and configuration templates for new servers.',
        category: 'SCRIPTS',
        downloadUrl: '#',
        authorEmail: 'friend@otv.dev',
        requiredTier: 'BRONZE',
        tags: ['starter', 'xml', 'lua'],
      },
      {
        title: 'Advanced Anti-Cheat LUA Module',
        description:
          'Robust anti-cheat implementations designed for mid-size Tibia servers with configurable thresholds.',
        category: 'SCRIPTS',
        downloadUrl: '#',
        authorEmail: 'developer@otv.dev',
        requiredTier: 'SILVER',
        tags: ['security', 'lua'],
      },
      {
        title: 'High-Resolution Sprites Pack',
        description:
          'A curated pack of HD sprites optimized for Tibia clients with seamless integration instructions.',
        category: 'ASSETS',
        downloadUrl: '#',
        authorEmail: 'member@otv.dev',
        requiredTier: 'NONE',
        tags: ['sprites', 'art'],
      },
      {
        title: 'Performance Monitoring Toolkit',
        description:
          'Server-side performance dashboard with graph visualizations and predictive load balancing tips.',
        category: 'TOOLS',
        downloadUrl: '#',
        authorEmail: 'support@otv.dev',
        requiredTier: 'GOLD',
        tags: ['monitoring', 'analytics'],
      },
      {
        title: 'Marketing Playbook for OT Servers',
        description:
          'Step-by-step guide to launching and promoting Tibia servers, including social media templates.',
        category: 'TUTORIALS',
        downloadUrl: '#',
        authorEmail: 'friend@otv.dev',
        requiredTier: 'BRONZE',
        tags: ['marketing', 'growth'],
      },
      {
        title: 'Open Tibia Engine Fork',
        description:
          'Feature-rich fork of the OT engine with modern QoL improvements and active maintenance.',
        category: 'ENGINES',
        downloadUrl: '#',
        authorEmail: 'developer@otv.dev',
        requiredTier: 'SILVER',
        tags: ['engine', 'c++'],
      },
      {
        title: 'Event Calendar Script Bundle',
        description:
          'Automated event scheduling scripts with reward distribution and leaderboard integration.',
        category: 'SCRIPTS',
        downloadUrl: '#',
        authorEmail: 'moderator@otv.dev',
        requiredTier: 'NONE',
        tags: ['events', 'automation'],
      },
    ]

    const resourceData = resourceSeedConfig
      .map<Prisma.ResourceCreateManyInput | null>(({ authorEmail, ...resource }) => {
        const authorId = userIdByEmail[authorEmail]
        if (!authorId) {
          console.warn(`Skipping resource seed: missing user for email ${authorEmail}`)
          return null
        }
        return {
          ...resource,
          authorId,
          category: resource.category as ResourceCategory,
          requiredTier: resource.requiredTier as DonationTier,
        }
      })
      .filter((item): item is Prisma.ResourceCreateManyInput => item !== null)

    if (resourceData.length > 0) {
      await prisma.resource.createMany({
        data: resourceData,
        skipDuplicates: true,
      })
    }
  }

  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@otv.dev' } })
  const friendUser = await prisma.user.findUnique({ where: { email: 'friend@otv.dev' } })

  const existingCategories = await prisma.forumCategory.count()
  if (existingCategories === 0 && adminUser && friendUser) {
    const categories = [
      {
        title: 'World Building & Lore',
        description: 'Share questlines, seasonal arcs, and immersive storytelling that reshape Tibia narratives.',
        threads: [
          {
            title: 'Designing a branching questline for high-level veterans',
            authorId: adminUser.id,
            content:
              'We are prototyping a multi-ending storyline that reacts to player factions. Looking for feedback on balancing rewards without diluting challenge.',
            posts: [
              {
                authorId: friendUser.id,
                content:
                  'Consider tying rewards to social choices rather than raw power to keep veterans engaged while leaving room for future chapters.',
              },
            ],
          },
        ],
      },
      {
        title: 'Systems & Mechanics Lab',
        description: 'Discuss combat loops, economy tweaks, class rewrites, and innovative OT mechanics.',
        threads: [
          {
            title: 'Dynamic difficulty scaling for seasonal bosses',
            authorId: friendUser.id,
            content:
              'Experimenting with player-driven difficulty that adjusts based on performance metrics. Looking for insights before rolling to alpha.',
            posts: [
              {
                authorId: adminUser.id,
                content:
                  'We can expose modifiers via Lua hooks so balancing happens without downtime. Happy to collaborate on telemetry dashboards.',
              },
            ],
          },
        ],
      },
      {
        title: 'Community Operations',
        description: 'Staff workflows, moderation playbooks, release cadences, and player retention strategies.',
        threads: [
          {
            title: 'Onboarding volunteers for live ops',
            authorId: adminUser.id,
            content:
              'We have a playbook for training support roles in under a week. Sharing templates and would love to hear your rituals.',
            posts: [],
          },
        ],
      },
    ]

    for (const category of categories) {
      const createdCategory = await prisma.forumCategory.create({
        data: {
          title: category.title,
          description: category.description,
          slug: slugify(category.title),
        },
      })

      for (const thread of category.threads) {
        await prisma.forumThread.create({
          data: {
            title: thread.title,
            slug: `${slugify(category.title)}-${slugify(thread.title)}`,
            content: thread.content,
            authorId: thread.authorId,
            categoryId: createdCategory.id,
            posts: {
              create: thread.posts.map((post) => ({
                authorId: post.authorId,
                content: post.content,
              })),
            },
          },
        })
      }
    }
  }
}

main()
  .catch((error) => {
    console.error('Seed script failed', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

