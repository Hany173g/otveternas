import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const serializeAd = (ad: any) => ({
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

// 🔒 Tier validation - بس Silver و Gold يقدروا يعملوا ads
function canCreateAd(userTier: string): boolean {
  return ['SILVER', 'GOLD'].includes(userTier)
}

// ⏰ Posting limits - Gold يومياً، Silver كل يومين
function getPostingCooldown(userTier: string): number {
  switch (userTier) {
    case 'GOLD': return 1 // يوم واحد
    case 'SILVER': return 2 // يومين
    default: return Infinity // مش مسموح
  }
}

// 📊 Priority ordering - Gold tier له أولوية
function getTierPriority(tier: string): number {
  switch (tier) {
    case 'GOLD': return 3
    case 'SILVER': return 2
    default: return 0
  }
}

// 🕒 Check if user can post based on last ad
async function canUserPost(userId: string, userTier: string): Promise<{ canPost: boolean; nextAllowedDate?: Date }> {
  const cooldownDays = getPostingCooldown(userTier)
  
  if (cooldownDays === Infinity) {
    return { canPost: false }
  }

  const lastAd = await prisma.serverAd.findFirst({
    where: { ownerId: userId },
    orderBy: { createdAt: 'desc' }
  })

  if (!lastAd) {
    return { canPost: true }
  }

  const daysSinceLastAd = (Date.now() - lastAd.createdAt.getTime()) / (1000 * 60 * 60 * 24)
  const canPost = daysSinceLastAd >= cooldownDays
  
  if (!canPost) {
    const nextAllowedDate = new Date(lastAd.createdAt.getTime() + (cooldownDays * 24 * 60 * 60 * 1000))
    return { canPost: false, nextAllowedDate }
  }

  return { canPost: true }
}

export async function GET() {
  try {
    const now = new Date()
    const ads = await prisma.serverAd.findMany({
      where: {
        status: 'ACTIVE',
        AND: [
          {
            OR: [
              { scheduledAt: null },
              { scheduledAt: { lte: now } },
            ],
          },
          {
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: now } },
            ],
          },
        ],
      },
      include: {
        owner: {
          select: {
            id: true,
            name: true,
            donationTier: true, // للـ priority
          },
        },
      },
    })

    // جلب الـ reactions لكل ad
    const adsWithReactions = await Promise.all(
      ads.map(async (ad) => {
        const reactions = await (prisma as any).reaction.groupBy({
          by: ['type'],
          where: { serverAdId: ad.id },
          _count: { type: true },
        })

        const likes = reactions.find((r: any) => r.type === 'LIKE')?._count?.type || 0
        const dislikes = reactions.find((r: any) => r.type === 'DISLIKE')?._count?.type || 0

        return {
          ...ad,
          likes,
          dislikes,
        }
      })
    )

    // ترتيب حسب الـ tier priority (Gold أول، Silver تاني)
    const sortedAds = adsWithReactions.sort((a, b) => {
      const aPriority = getTierPriority(a.owner.donationTier)
      const bPriority = getTierPriority(b.owner.donationTier)
      
      if (aPriority !== bPriority) {
        return bPriority - aPriority // أعلى priority أول
      }
      
      // لو نفس الـ tier، ترتيب حسب التاريخ
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })

    return NextResponse.json({ ads: sortedAds.map(serializeAd) }, { status: 200 })
  } catch (error) {
    console.error('Error fetching server ads:', error)
    return NextResponse.json({ error: 'Failed to fetch server ads' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 🔒 التحقق من الـ user tier
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { donationTier: true }
    })

    if (!user || !canCreateAd(user.donationTier)) {
      return NextResponse.json({ 
        error: 'Access denied. Only Silver and Gold tier users can create server ads.',
        requiredTier: 'SILVER or GOLD',
        currentTier: user?.donationTier || 'NONE'
      }, { status: 403 })
    }

    // ⏰ التحقق من الـ posting cooldown
    const postingCheck = await canUserPost(session.user.id, user.donationTier)
    if (!postingCheck.canPost) {
      const cooldownDays = getPostingCooldown(user.donationTier)
      return NextResponse.json({ 
        error: `You can only post once every ${cooldownDays} day(s). ${user.donationTier} tier limit.`,
        nextAllowedDate: postingCheck.nextAllowedDate?.toISOString(),
        tierLimit: `${user.donationTier}: ${cooldownDays} day(s)`
      }, { status: 429 }) // Too Many Requests
    }

    const body = await request.json()
    const { title, description, serverUrl, thumbnailUrl, videoUrl, scheduledAt, expiresAt } = body

    if (!title || !description || !serverUrl || !thumbnailUrl) {
      return NextResponse.json({ error: 'Missing required fields (title, description, serverUrl, thumbnailUrl)' }, { status: 400 })
    }

    // 🖼️ Validate uploaded image URL
    if (!thumbnailUrl.startsWith('/uploads/server-ads/images/')) {
      return NextResponse.json({ error: 'Invalid thumbnail URL. Please upload an image first.' }, { status: 400 })
    }

    // 🎥 Validate video URL if provided
    if (videoUrl && !videoUrl.startsWith('/uploads/server-ads/videos/')) {
      return NextResponse.json({ error: 'Invalid video URL. Please upload a video first.' }, { status: 400 })
    }

    // إنشاء slug من العنوان
    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // إزالة الرموز الخاصة
      .replace(/\s+/g, '-') // استبدال المسافات بـ -
      .replace(/-+/g, '-') // إزالة الـ - المتكررة
      .trim()

    // التأكد من أن الـ slug فريد
    let slug = baseSlug
    let counter = 1
    while (await (prisma as any).serverAd.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter}`
      counter++
    }

    const newAd = await (prisma as any).serverAd.create({
      data: {
        title,
        slug,
        description,
        serverUrl,
        thumbnail: thumbnailUrl, // uploaded image path
        videoUrl: videoUrl || null,
        status: 'PENDING', // يحتاج موافقة الإدارة
        ownerId: session.user.id,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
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

    return NextResponse.json({ 
      ad: serializeAd({ ...newAd, likes: 0, dislikes: 0 }),
      message: 'Server ad created successfully. Pending admin approval.',
      tierInfo: {
        tier: user.donationTier,
        nextPostAllowed: new Date(Date.now() + (getPostingCooldown(user.donationTier) * 24 * 60 * 60 * 1000)).toISOString()
      }
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating server ad:', error)
    return NextResponse.json({ error: 'Failed to create server ad' }, { status: 500 })
  }
}
