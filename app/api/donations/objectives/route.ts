import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { ObjectiveStatus } from '@prisma/client'

export async function GET() {
  try {
    const objectives = await prisma.donationObjective.findMany({
      where: { status: ObjectiveStatus.ACTIVE },
      orderBy: { createdAt: 'asc' },
    })

    const serializedObjectives = objectives.map((objective) => ({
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

    return NextResponse.json({ objectives: serializedObjectives }, { status: 200 })
  } catch (error) {
    console.error('Error fetching objectives:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
