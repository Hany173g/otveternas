import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { contentType, contentId } = await request.json()

    if (!contentType || !contentId) {
      return NextResponse.json(
        { error: 'Missing contentType or contentId' },
        { status: 400 }
      )
    }

    // Build where clause based on content type
    const whereClause: any = {
      userId: session.user.id,
      type: 'VIEW'
    }

    switch (contentType) {
      case 'marketplace':
        whereClause.marketplaceOfferId = contentId
        break
      case 'serverAd':
        whereClause.serverAdId = contentId
        break
      default:
        return NextResponse.json(
          { error: 'Invalid content type' },
          { status: 400 }
        )
    }

    // Check if user already viewed this content
    const existingView = await (prisma as any).reaction.findFirst({
      where: whereClause
    })

    if (existingView) {
      return NextResponse.json({ message: 'Already viewed' })
    }

    // Create view record and increment counter
    const reactionData: any = {
      type: 'VIEW',
      userId: session.user.id,
      ipAddress: '127.0.0.1', // dummy value
    }

    switch (contentType) {
      case 'marketplace':
        reactionData.marketplaceOfferId = contentId
        break
      case 'serverAd':
        reactionData.serverAdId = contentId
        break
    }

    await Promise.all([
      (prisma as any).reaction.create({
        data: reactionData
      }),
      contentType === 'marketplace' 
        ? prisma.marketplaceOffer.update({
            where: { id: contentId },
            data: { views: { increment: 1 } }
          })
        : prisma.serverAd.update({
            where: { id: contentId },
            data: { views: { increment: 1 } }
          })
    ])

    return NextResponse.json({ message: 'View tracked successfully' })
  } catch (error) {
    console.error('Error tracking view:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
