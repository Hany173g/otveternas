import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
const forbidden = () => NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 })

async function ensureAdmin() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    return { type: 'error' as const, response: unauthorized() }
  }

  const adminUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  })

  if (!adminUser || adminUser.role !== 'ADMINISTRATOR') {
    return { type: 'error' as const, response: forbidden() }
  }

  return { type: 'success' as const }
}

export async function GET() {
  const check = await ensureAdmin()
  if (check.type === 'error') return check.response

  try {
    const objectives = await prisma.donationObjective.findMany({
      orderBy: { createdAt: 'desc' },
    })

    const serialized = objectives.map((objective) => ({
      id: objective.id,
      title: objective.title,
      description: objective.description,
      developer: objective.developer,
      system: objective.system,
      targetAmount: objective.targetAmount,
      currentAmount: objective.currentAmount,
      status: objective.status,
      createdAt: objective.createdAt.toISOString(),
      updatedAt: objective.updatedAt.toISOString(),
    }))

    return NextResponse.json({ objectives: serialized }, { status: 200 })
  } catch (error) {
    console.error('Error fetching objectives:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const check = await ensureAdmin()
  if (check.type === 'error') return check.response

  try {
    const { title, description, developer, system, targetAmount } = await request.json()

    if (!title || !description || !developer || !system || !targetAmount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const numericTarget = Number(targetAmount)
    if (Number.isNaN(numericTarget) || numericTarget <= 0) {
      return NextResponse.json({ error: 'Target amount must be greater than zero' }, { status: 400 })
    }

    const created = await prisma.donationObjective.create({
      data: {
        title,
        description,
        developer,
        system,
        targetAmount: Math.round(numericTarget),
      },
    })

    return NextResponse.json({ objectiveId: created.id }, { status: 201 })
  } catch (error) {
    console.error('Error creating objective:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const check = await ensureAdmin()
  if (check.type === 'error') return check.response

  try {
    const { id, title, description, developer, system, targetAmount, currentAmount, status } = await request.json()

    if (!id) {
      return NextResponse.json({ error: 'Objective id is required' }, { status: 400 })
    }

    const data: Record<string, unknown> = {}
    if (title !== undefined) data.title = title
    if (description !== undefined) data.description = description
    if (developer !== undefined) data.developer = developer
    if (system !== undefined) data.system = system

    if (targetAmount !== undefined) {
      const numericTarget = Number(targetAmount)
      if (Number.isNaN(numericTarget) || numericTarget < 0) {
        return NextResponse.json({ error: 'Target amount must be zero or greater' }, { status: 400 })
      }
      data.targetAmount = Math.round(numericTarget)
    }

    if (currentAmount !== undefined) {
      const numericCurrent = Number(currentAmount)
      if (Number.isNaN(numericCurrent) || numericCurrent < 0) {
        return NextResponse.json({ error: 'Current amount must be zero or greater' }, { status: 400 })
      }
      data.currentAmount = Math.round(numericCurrent)
    }

    if (status !== undefined) {
      if (!['ACTIVE', 'COMPLETED', 'CANCELLED'].includes(status)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      data.status = status
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No data provided for update' }, { status: 400 })
    }

    await prisma.donationObjective.update({
      where: { id },
      data,
    })

    return NextResponse.json({ message: 'Objective updated' }, { status: 200 })
  } catch (error) {
    console.error('Error updating objective:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const check = await ensureAdmin()
  if (check.type === 'error') return check.response

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')

  if (!id) {
    return NextResponse.json({ error: 'Objective id is required' }, { status: 400 })
  }

  try {
    await prisma.donationObjective.delete({ where: { id } })
    return NextResponse.json({ message: 'Objective deleted' }, { status: 200 })
  } catch (error) {
    console.error('Error deleting objective:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
