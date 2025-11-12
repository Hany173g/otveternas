import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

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

// 🕒 Check if user can post based on last ad
async function canUserPost(userId: string, userTier: string): Promise<{ canPost: boolean; nextAllowedDate?: Date; lastAdDate?: Date }> {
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
    return { canPost: false, nextAllowedDate, lastAdDate: lastAd.createdAt }
  }

  return { canPost: true, lastAdDate: lastAd.createdAt }
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // جلب معلومات المستخدم
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { 
        donationTier: true,
        name: true 
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // التحقق من إمكانية إنشاء إعلان
    const canCreate = canCreateAd(user.donationTier)
    
    if (!canCreate) {
      return NextResponse.json({
        canCreateAd: false,
        reason: 'INSUFFICIENT_TIER',
        currentTier: user.donationTier,
        requiredTier: 'SILVER or GOLD',
        message: 'Only Silver and Gold tier users can create server ads.'
      }, { status: 200 })
    }

    // التحقق من الـ cooldown
    const postingCheck = await canUserPost(session.user.id, user.donationTier)
    const cooldownDays = getPostingCooldown(user.donationTier)

    return NextResponse.json({
      canCreateAd: postingCheck.canPost,
      reason: postingCheck.canPost ? 'ALLOWED' : 'COOLDOWN_ACTIVE',
      currentTier: user.donationTier,
      tierLimits: {
        GOLD: '1 day',
        SILVER: '2 days'
      },
      cooldownInfo: {
        cooldownDays,
        lastAdDate: postingCheck.lastAdDate?.toISOString(),
        nextAllowedDate: postingCheck.nextAllowedDate?.toISOString(),
        hoursRemaining: postingCheck.nextAllowedDate 
          ? Math.ceil((postingCheck.nextAllowedDate.getTime() - Date.now()) / (1000 * 60 * 60))
          : 0
      },
      message: postingCheck.canPost 
        ? 'You can create a new server ad now.'
        : `You can post again in ${Math.ceil((postingCheck.nextAllowedDate!.getTime() - Date.now()) / (1000 * 60 * 60))} hours.`
    }, { status: 200 })

  } catch (error) {
    console.error('Error checking ad limits:', error)
    return NextResponse.json({ error: 'Failed to check limits' }, { status: 500 })
  }
}
