import { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXTAUTH_URL || 'https://otveterans.net'

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/marketplace`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/resources`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/server-ads`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/forum`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/donate`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.7,
    },
  ]

  // Dynamic pages - Marketplace offers
  const offers = await prisma.marketplaceOffer.findMany({
    where: {
      status: { in: ['ACTIVE', 'PENDING'] },
    },
    select: {
      id: true,
      updatedAt: true,
    },
    take: 1000, // Limit to prevent huge sitemaps
  })

  const offerPages: MetadataRoute.Sitemap = offers.map((offer) => ({
    url: `${baseUrl}/marketplace/${offer.id}`,
    lastModified: offer.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  // Dynamic pages - Resources
  const resources = await prisma.resource.findMany({
    select: {
      id: true,
      updatedAt: true,
    },
    take: 1000,
  })

  const resourcePages: MetadataRoute.Sitemap = resources.map((resource) => ({
    url: `${baseUrl}/resources/${resource.id}`,
    lastModified: resource.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  // Dynamic pages - Forum threads
  const threads = await prisma.forumThread.findMany({
    select: {
      id: true,
      slug: true,
      updatedAt: true,
      category: {
        select: {
          slug: true,
        },
      },
    },
    take: 1000,
  })

  const threadPages: MetadataRoute.Sitemap = threads.map((thread) => ({
    url: `${baseUrl}/forum/${thread.category.slug}/${thread.slug}`,
    lastModified: thread.updatedAt,
    changeFrequency: 'daily',
    priority: 0.6,
  }))

  return [...staticPages, ...offerPages, ...resourcePages, ...threadPages]
}

