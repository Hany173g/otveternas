import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@prisma/client'

const validRoles = [
  'ADMINISTRATOR',
  'MODERATOR',
  'SUPPORT',
  'COMMUNITY_FRIEND',
  'DEVELOPER',
  'MEMBER',
] as const

const validDonationTiers = ['NONE', 'BRONZE', 'SILVER', 'GOLD'] as const

function ensureAdmin(role?: string | null) {
  return role === 'ADMINISTRATOR'
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!ensureAdmin(admin?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        donationTier: true,
        createdAt: true,
      },
    })

    const serialized = users.map((user) => ({
      ...user,
      createdAt: user.createdAt.toISOString(),
    }))

    return NextResponse.json({ users: serialized }, { status: 200 })
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!ensureAdmin(admin?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const { userId, role, donationTier } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    const updates: Record<string, any> = {}

    if (role) {
      const normalizedRole = String(role).toUpperCase()
      if (!validRoles.includes(normalizedRole as typeof validRoles[number])) {
        return NextResponse.json(
          { error: 'Invalid role' },
          { status: 400 }
        )
      }
      updates.role = normalizedRole
    }

    if (donationTier) {
      const normalizedTier = String(donationTier).toUpperCase()
      if (!validDonationTiers.includes(normalizedTier as typeof validDonationTiers[number])) {
        return NextResponse.json(
          { error: 'Invalid donation tier' },
          { status: 400 }
        )
      }
      updates.donationTier = normalizedTier
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No updates specified' },
        { status: 400 }
      )
    }

    try {
      await prisma.user.update({
        where: { id: userId },
        data: updates,
      })
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(
      { message: 'User updated successfully' },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    })

    if (!ensureAdmin(admin?.role)) {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    if (userId === session.user.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own account' },
        { status: 400 }
      )
    }

    try {
      await prisma.user.delete({
        where: { id: userId },
      })
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(
      { message: 'User deleted successfully' },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

