import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const tierOrder: Record<string, number> = {
  NONE: 0,
  BRONZE: 1,
  SILVER: 2,
  GOLD: 3,
}

function normalizeTier(tier: string) {
  const upper = tier.toUpperCase()
  if (!['BRONZE', 'SILVER', 'GOLD'].includes(upper)) {
    throw new Error('Invalid tier')
  }
  return upper as 'BRONZE' | 'SILVER' | 'GOLD'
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

    const { amount, tier, objectiveId } = await request.json()

    if (!amount || !tier) {
      return NextResponse.json(
        { error: 'Invalid donation data' },
        { status: 400 }
      )
    }

    const normalizedTier = normalizeTier(tier)

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        donationTier: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const numericAmount = Number(amount)
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number' },
        { status: 400 }
      )
    }

    if (objectiveId) {
      const objectiveExists = await prisma.donationObjective.findUnique({
        where: { id: objectiveId },
        select: { id: true },
      })

      if (!objectiveExists) {
        return NextResponse.json(
          { error: 'Objective not found' },
          { status: 404 }
        )
      }
    }

    const createdDonation = await prisma.$transaction(async (tx) => {
      const createdDonation = await tx.donation.create({
        data: {
          amount: Math.round(numericAmount),
          tier: normalizedTier,
          donorId: user.id,
          objectiveId: objectiveId ?? null,
        },
        include: {
          objective: true,
        },
      })

      if (objectiveId) {
        const updatedObjective = await tx.donationObjective.update({
          where: { id: objectiveId },
          data: {
            currentAmount: {
              increment: Math.round(numericAmount),
            },
          },
        })

        if (updatedObjective.currentAmount >= updatedObjective.targetAmount && updatedObjective.status !== 'COMPLETED') {
          await tx.donationObjective.update({
            where: { id: objectiveId },
            data: { status: 'COMPLETED' },
          })
        }
      }

      const currentTierRank = tierOrder[user.donationTier]
      const newTierRank = tierOrder[normalizedTier]
      if (newTierRank > currentTierRank) {
        await tx.user.update({
          where: { id: user.id },
          data: { donationTier: normalizedTier },
        })
      }

      return createdDonation
    })
    return NextResponse.json(
      {
        donation: {
          id: createdDonation.id,
          amount: createdDonation.amount,
          tier: createdDonation.tier,
          createdAt: createdDonation.createdAt.toISOString(),
          objectiveId: createdDonation.objectiveId,
        },
        message: 'Donation created successfully',
      },
      { status: 201 }
    )
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Invalid tier') {
      return NextResponse.json(
        { error: 'Invalid donation tier' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

