import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const serializeDetailedAd = (ad: any) => ({
  id: ad.id,
  userId: ad.ownerId,
  userName: ad.owner.name,
  userTier: ad.owner.donationTier,
  title: ad.title,
  slug: ad.slug,
  description: ad.description,
  serverUrl: ad.serverUrl,
  thumbnail: ad.thumbnail,
  videoUrl: ad.videoUrl,
  status: ad.status,
  views: ad.views,
  likes: ad.likes || 0,
  dislikes: ad.dislikes || 0,
  createdAt: ad.createdAt.toISOString(),
  updatedAt: ad.updatedAt.toISOString(),
  scheduledAt: ad.scheduledAt ? ad.scheduledAt.toISOString() : undefined,
  expiresAt: ad.expiresAt ? ad.expiresAt.toISOString() : undefined,
})

// 📊 Record unique view
async function recordUniqueView(adId: string, userId?: string, ipAddress?: string): Promise<boolean> {
  try {
    // Check if already viewed by this user/IP
    const whereClause: any = {
      serverAdId: adId,
      OR: []
    }

    if (userId) {
      whereClause.OR.push({ userId })
    }
    
    if (ipAddress) {
      whereClause.OR.push({ ipAddress })
    }

    const existingView = await (prisma as any).reaction.findFirst({
      where: whereClause
    })

    if (existingView) {
      return false // Already viewed
    }

    // Increment view counter
    await prisma.serverAd.update({
      where: { id: adId },
      data: { views: { increment: 1 } }
    })

    return true
  } catch (error) {
    console.error('Error recording view:', error)
    return false
  }
}

export async function GET(
  request: Request,
  { params }: { params: { slug: string } }
) {
  try {
    const { slug } = params
    const session = await getServerSession(authOptions)

    const ad = await (prisma as any).serverAd.findUnique({
      where: { 
        slug,
        status: 'ACTIVE' // بس الـ active ads
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            donationTier: true,
          },
        },
      },
    })

    if (!ad) {
      return NextResponse.json({ error: 'Server ad not found' }, { status: 404 })
    }

    // جلب الـ reactions
    const reactions = await (prisma as any).reaction.groupBy({
      by: ['type'],
      where: { serverAdId: ad.id },
      _count: { type: true },
    })

    const likes = reactions.find((r: any) => r.type === 'LIKE')?._count?.type || 0
    const dislikes = reactions.find((r: any) => r.type === 'DISLIKE')?._count?.type || 0

    const adWithReactions = {
      ...ad,
      likes,
      dislikes,
    }

    // تسجيل view فريد
    const forwarded = request.headers.get('x-forwarded-for')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim()
      : request.headers.get('x-real-ip') || '127.0.0.1'

    await recordUniqueView(ad.id, session?.user?.id, ipAddress)

    return NextResponse.json({ 
      ad: serializeDetailedAd(adWithReactions),
      viewerCanReact: !!session?.user // للـ frontend
    }, { status: 200 })
  } catch (error) {
    console.error('Error fetching server ad details:', error)
    return NextResponse.json({ error: 'Failed to fetch server ad' }, { status: 500 })
  }
}
