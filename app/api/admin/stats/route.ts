import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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

    if (!admin || admin.role !== 'ADMINISTRATOR') {
      return NextResponse.json(
        { error: 'Forbidden - Admin access required' },
        { status: 403 }
      )
    }

    const [totalUsers, totalOffers, totalServerAds, totalResources, donationsAggregate, usersByRoleRaw, offersByStatusRaw, adsByStatusRaw, donationsByTierRaw] =
      await Promise.all([
        prisma.user.count(),
        prisma.marketplaceOffer.count(),
        prisma.serverAd.count(),
        prisma.resource.count(),
        prisma.donation.aggregate({ _sum: { amount: true } }),
        prisma.user.groupBy({
          by: ['role'],
          _count: { role: true },
        }),
        prisma.marketplaceOffer.groupBy({
          by: ['status'],
          _count: { status: true },
        }),
        prisma.serverAd.groupBy({
          by: ['status'],
          _count: { status: true },
        }),
        prisma.donation.groupBy({
          by: ['tier'],
          _count: { tier: true },
        }),
      ])

    const usersByRole = usersByRoleRaw.reduce<Record<string, number>>((acc, item) => {
      acc[item.role] = item._count.role
      return acc
    }, {})

    const offersByStatus = offersByStatusRaw.reduce<Record<string, number>>((acc, item) => {
      acc[item.status] = item._count.status
      return acc
    }, {})

    const adsByStatus = adsByStatusRaw.reduce<Record<string, number>>((acc, item) => {
      acc[item.status] = item._count.status
      return acc
    }, {})

    const donationsByTier = donationsByTierRaw.reduce<Record<string, number>>((acc, item) => {
      acc[item.tier] = item._count.tier
      return acc
    }, {})

    return NextResponse.json(
      {
        stats: {
          totalUsers,
          totalOffers,
          totalServerAds,
          totalDonations: donationsAggregate._sum.amount ?? 0,
          totalResources,
          usersByRole,
          offersByStatus,
          adsByStatus,
          donationsByTier,
        },
      },
      { status: 200 }
    )
  } catch (error: unknown) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

