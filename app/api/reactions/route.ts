import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    let contentType, contentId, reactionType
    
    // Support both JSON and form data
    const contentTypeHeader = request.headers.get('content-type')
    if (contentTypeHeader?.includes('application/json')) {
      const data = await request.json()
      contentType = data.contentType
      contentId = data.contentId
      reactionType = data.reactionType
    } else {
      // Form data
      const formData = await request.formData()
      contentType = formData.get('contentType')
      contentId = formData.get('contentId')
      reactionType = formData.get('reactionType')
    }

    if (!contentType || !contentId || !reactionType) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!['LIKE', 'DISLIKE'].includes(reactionType)) {
      return NextResponse.json(
        { error: 'Invalid reaction type' },
        { status: 400 }
      )
    }

    // Get user session
    const session = await getServerSession(authOptions)
    const userId = session?.user?.id
    
    // منع غير المسجلين من الـ reaction
    if (!userId) {
      return NextResponse.json(
        { error: 'You must be logged in to react' },
        { status: 401 }
      )
    }

    // Get IP address
    const forwarded = request.headers.get('x-forwarded-for')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim()
      : request.headers.get('x-real-ip') || 
        request.ip || 
        '127.0.0.1'

    // Prepare reaction data
    const reactionData: any = {
      type: reactionType,
      userId: userId || null,
      ipAddress,
    }

    // Set content ID based on type
    switch (contentType) {
      case 'marketplace':
        reactionData.marketplaceOfferId = contentId
        break
      case 'serverAd':
        reactionData.serverAdId = contentId
        break
      case 'resource':
        reactionData.resourceId = contentId
        break
      default:
        return NextResponse.json(
          { error: 'Invalid content type' },
          { status: 400 }
        )
    }

    // Check if user already has a reaction for this content
    const whereClause: any = {
      [userId ? 'userId' : 'ipAddress']: userId || ipAddress,
    }
    
    switch (contentType) {
      case 'marketplace':
        whereClause.marketplaceOfferId = contentId
        break
      case 'serverAd':
        whereClause.serverAdId = contentId
        break
      case 'resource':
        whereClause.resourceId = contentId
        break
    }

    const existingReaction = await (prisma as any).reaction.findFirst({
      where: whereClause
    })

    if (existingReaction) {
      if (existingReaction.type === reactionType) {
        // Same reaction - remove it (toggle off)
        await (prisma as any).reaction.delete({
          where: { id: existingReaction.id }
        })
        
        return NextResponse.json({ 
          success: true, 
          action: 'removed',
          reactionType: null
        })
      } else {
        // Different reaction - update it
        await (prisma as any).reaction.update({
          where: { id: existingReaction.id },
          data: { type: reactionType }
        })
        
        // Check if this is a form submission (redirect) or JSON request
        if (!contentTypeHeader?.includes('application/json')) {
          // Form submission - redirect back
          const referer = request.headers.get('referer') || '/server-ads'
          return NextResponse.redirect(referer)
        }
        
        return NextResponse.json({ 
          success: true, 
          action: 'updated',
          reactionType
        })
      }
    } else {
      // No existing reaction - create new one
      await (prisma as any).reaction.create({
        data: reactionData
      })
      
      // Check if this is a form submission (redirect) or JSON request
      if (!contentTypeHeader?.includes('application/json')) {
        // Form submission - redirect back
        const referer = request.headers.get('referer') || '/server-ads'
        return NextResponse.redirect(referer)
      }
      
      return NextResponse.json({ 
        success: true, 
        action: 'created',
        reactionType
      })
    }
  } catch (error) {
    console.error('Error handling reaction:', error)
    return NextResponse.json(
      { error: 'Failed to handle reaction' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const contentType = searchParams.get('contentType')
    const contentId = searchParams.get('contentId')

    if (!contentType || !contentId) {
      return NextResponse.json(
        { error: 'Missing contentType or contentId' },
        { status: 400 }
      )
    }

    // Build where clause for counting reactions
    const whereClause: any = {}
    
    switch (contentType) {
      case 'marketplace':
        whereClause.marketplaceOfferId = contentId
        break
      case 'serverAd':
        whereClause.serverAdId = contentId
        break
      case 'resource':
        whereClause.resourceId = contentId
        break
      default:
        return NextResponse.json(
          { error: 'Invalid content type' },
          { status: 400 }
        )
    }

    // Get reaction counts
    const [likes, dislikes] = await Promise.all([
      (prisma as any).reaction.count({
        where: { ...whereClause, type: 'LIKE' }
      }),
      (prisma as any).reaction.count({
        where: { ...whereClause, type: 'DISLIKE' }
      })
    ])

    // Get user's current reaction if authenticated
    const session = await getServerSession(authOptions)
    const userId = session?.user?.id
    
    let userReaction = null
    if (userId) {
      const reaction = await (prisma as any).reaction.findFirst({
        where: { ...whereClause, userId }
      })
      userReaction = reaction?.type || null
    }

    return NextResponse.json({
      likes,
      dislikes,
      userReaction
    })
  } catch (error) {
    console.error('Error fetching reactions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch reactions' },
      { status: 500 }
    )
  }
}
