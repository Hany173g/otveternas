import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ResourceCategory, DonationTier } from '@prisma/client'

export async function GET() {
  try {
    const resources = await prisma.resource.findMany({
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

    const serializedResources = resources.map((resource) => ({
      id: resource.id,
      title: resource.title,
      description: resource.description,
      category: resource.category,
      downloadUrl: resource.downloadUrl,
      requiredTier: resource.requiredTier,
      tags: resource.tags,
      views: resource.views,
      authorId: resource.authorId,
      authorName: resource.author.name,
      createdAt: resource.createdAt.toISOString(),
      updatedAt: resource.updatedAt.toISOString(),
    }))

    return NextResponse.json({ resources: serializedResources }, { status: 200 })
  } catch (error) {
    console.error('Error fetching resources:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { title, description, category, downloadUrl, requiredTier, tags } = await request.json()

    if (!title || !description || !category || !downloadUrl) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!Object.values(ResourceCategory).includes(category)) {
      return NextResponse.json(
        { error: 'Invalid category' },
        { status: 400 }
      )
    }

    if (requiredTier && !Object.values(DonationTier).includes(requiredTier)) {
      return NextResponse.json(
        { error: 'Invalid tier requirement' },
        { status: 400 }
      )
    }

    const resource = await prisma.resource.create({
      data: {
        title,
        description,
        category,
        downloadUrl,
        requiredTier: requiredTier || DonationTier.NONE,
        tags: Array.isArray(tags) ? tags : [],
        authorId: session.user.id,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    const serializedResource = {
      id: resource.id,
      title: resource.title,
      description: resource.description,
      category: resource.category,
      downloadUrl: resource.downloadUrl,
      requiredTier: resource.requiredTier,
      tags: resource.tags,
      views: resource.views,
      authorId: resource.authorId,
      authorName: resource.author.name,
      createdAt: resource.createdAt.toISOString(),
      updatedAt: resource.updatedAt.toISOString(),
    }

    return NextResponse.json({ resource: serializedResource }, { status: 201 })
  } catch (error) {
    console.error('Error creating resource:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

