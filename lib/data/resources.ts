export type ResourceTierRequirement = 'None' | 'Bronze' | 'Silver' | 'Gold'

export interface ResourceItem {
  id: string
  title: string
  description: string
  category: 'Scripts' | 'Maps' | 'Tools' | 'Engines' | 'Tutorials' | 'Assets'
  downloadUrl: string
  author: string
  requiredTier: ResourceTierRequirement
  tags: string[]
}

export const resourceItems: ResourceItem[] = [
  {
    id: 'resource-1',
    title: 'Tibia OT Server Starter Pack',
    description:
      'Complete starter kit with map files, NPC scripts, and configuration templates for new servers.',
    category: 'Scripts',
    downloadUrl: '#',
    author: 'Community Friend',
    requiredTier: 'Bronze',
    tags: ['starter', 'xml', 'lua'],
  },
  {
    id: 'resource-2',
    title: 'Advanced Anti-Cheat LUA Module',
    description:
      'Robust anti-cheat implementations designed for mid-size Tibia servers with configurable thresholds.',
    category: 'Scripts',
    downloadUrl: '#',
    author: 'Developer',
    requiredTier: 'Silver',
    tags: ['security', 'lua'],
  },
  {
    id: 'resource-3',
    title: 'High-Resolution Sprites Pack',
    description:
      'A curated pack of HD sprites optimized for Tibia clients with seamless integration instructions.',
    category: 'Assets',
    downloadUrl: '#',
    author: 'Member',
    requiredTier: 'None',
    tags: ['sprites', 'art'],
  },
  {
    id: 'resource-4',
    title: 'Performance Monitoring Toolkit',
    description:
      'Server-side performance dashboard with graph visualizations and predictive load balancing tips.',
    category: 'Tools',
    downloadUrl: '#',
    author: 'Support',
    requiredTier: 'Gold',
    tags: ['monitoring', 'analytics'],
  },
  {
    id: 'resource-5',
    title: 'Marketing Playbook for OT Servers',
    description:
      'Step-by-step guide to launching and promoting Tibia servers, including social media templates.',
    category: 'Tutorials',
    downloadUrl: '#',
    author: 'Community Friend',
    requiredTier: 'Bronze',
    tags: ['marketing', 'growth'],
  },
  {
    id: 'resource-6',
    title: 'Open Tibia Engine Fork',
    description:
      'Feature-rich fork of the OT engine with modern QoL improvements and active maintenance.',
    category: 'Engines',
    downloadUrl: '#',
    author: 'Developer',
    requiredTier: 'Silver',
    tags: ['engine', 'c++'],
  },
  {
    id: 'resource-7',
    title: 'Event Calendar Script Bundle',
    description:
      'Automated event scheduling scripts with reward distribution and leaderboard integration.',
    category: 'Scripts',
    downloadUrl: '#',
    author: 'Moderator',
    requiredTier: 'None',
    tags: ['events', 'automation'],
  },
]

const tierRank: Record<ResourceTierRequirement, number> = {
  None: 0,
  Bronze: 1,
  Silver: 2,
  Gold: 3,
}

const donationTierRank: Record<string, number> = {
  None: 0,
  Bronze: 1,
  Silver: 2,
  Gold: 3,
}

export function hasTierAccess(
  requiredTier: ResourceTierRequirement,
  userTier: string | undefined,
) {
  const userRank = donationTierRank[userTier ?? 'None'] ?? 0
  return userRank >= tierRank[requiredTier]
}

