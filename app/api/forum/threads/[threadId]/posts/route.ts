import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

export async function POST(
  request: Request,
  { params }: { params: { threadId: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Handle both form data and JSON
    let content: string
    const contentType = request.headers.get('content-type')
    
    if (contentType?.includes('application/json')) {
      const body = await request.json()
      content = body.content
    } else {
      const formData = await request.formData()
      content = formData.get('content') as string
    }

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content is required' },
        { status: 400 }
      )
    }

    // Check if thread exists and is not locked
    const thread = await prisma.forumThread.findUnique({
      where: { id: params.threadId },
      include: {
        category: {
          select: {
            slug: true,
          },
        },
      },
    })

    if (!thread) {
      return NextResponse.json(
        { error: 'Thread not found' },
        { status: 404 }
      )
    }

    if (thread.locked) {
      return NextResponse.json(
        { error: 'Thread is locked' },
        { status: 403 }
      )
    }

    const post = await prisma.forumPost.create({
      data: {
        content: content.trim(),
        authorId: session.user.id,
        threadId: thread.id,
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

    // Update thread's updatedAt
    await prisma.forumThread.update({
      where: { id: thread.id },
      data: { updatedAt: new Date() },
    })

    // Redirect to thread page
    if (contentType?.includes('application/json')) {
      return NextResponse.json(
        {
          post: {
            id: post.id,
            content: post.content,
            authorName: post.author.name,
            createdAt: post.createdAt.toISOString(),
          },
          message: 'Post created successfully',
        },
        { status: 201 }
      )
    } else {
      return NextResponse.redirect(
        new URL(`/forum/${thread.category.slug}/${thread.slug}`, request.url)
      )
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Thread not found' },
        { status: 404 }
      )
    }

    console.error('Error creating post:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

