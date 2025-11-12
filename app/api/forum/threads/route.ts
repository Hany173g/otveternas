import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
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

    const { title, content, categoryId } = await request.json()

    if (!title || !content || !categoryId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if category exists
    const category = await prisma.forumCategory.findUnique({
      where: { id: categoryId },
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Generate unique slug
    const baseSlug = slugify(title)
    let slug = `${category.slug}-${baseSlug}`
    let counter = 1

    while (await prisma.forumThread.findUnique({ where: { slug } })) {
      slug = `${category.slug}-${baseSlug}-${counter}`
      counter++
    }

    const thread = await prisma.forumThread.create({
      data: {
        title,
        content,
        slug,
        authorId: session.user.id,
        categoryId,
      },
      include: {
        category: {
          select: {
            slug: true,
          },
        },
      },
    })

    return NextResponse.json(
      {
        thread: {
          id: thread.id,
          title: thread.title,
          slug: thread.slug,
          categorySlug: thread.category.slug,
        },
        message: 'Thread created successfully',
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating thread:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

