import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

function isAdmin(role?: string | null) {
  return role === 'ADMINISTRATOR'
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!isAdmin(user?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    try {
      await prisma.forumThread.delete({
        where: { id: params.id },
      })
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json(
          { error: 'Thread not found' },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(
      { message: 'Thread deleted successfully' },
      { status: 200 }
    )
  } catch (error: unknown) {
    console.error('Error deleting thread:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!isAdmin(user?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { title, content, locked, pinned } = body

    const updates: Record<string, any> = {}
    
    if (title !== undefined) updates.title = title
    if (content !== undefined) updates.content = content
    if (locked !== undefined) updates.locked = locked
    if (pinned !== undefined) updates.pinned = pinned

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No updates provided' },
        { status: 400 }
      )
    }

    try {
      const updated = await prisma.forumThread.update({
        where: { id: params.id },
        data: updates,
      })

      return NextResponse.json(
        { message: 'Thread updated successfully', thread: updated },
        { status: 200 }
      )
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json(
          { error: 'Thread not found' },
          { status: 404 }
        )
      }
      throw error
    }
  } catch (error: unknown) {
    console.error('Error updating thread:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

