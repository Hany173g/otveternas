import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// Simple in-memory cache to track views per IP
const viewCache = new Map<string, Set<string>>()

export async function POST(request: NextRequest) {
  try {
    const { contentType, contentId } = await request.json()

    if (!contentType || !contentId) {
      return NextResponse.json(
        { error: 'Missing contentType or contentId' },
        { status: 400 }
      )
    }

    // Get IP address
    const forwarded = request.headers.get('x-forwarded-for')
    const ipAddress = forwarded 
      ? forwarded.split(',')[0].trim()
      : request.headers.get('x-real-ip') || 
        request.ip || 
        '127.0.0.1'

    // Create unique key for this view
    const viewKey = `${contentType}:${contentId}`
    
    // Check if this IP already viewed this content
    if (!viewCache.has(ipAddress)) {
      viewCache.set(ipAddress, new Set())
    }
    
    const userViews = viewCache.get(ipAddress)!
    
    if (userViews.has(viewKey)) {
      return NextResponse.json({ 
        success: true, 
        newView: false,
        message: 'Already viewed'
      })
    }

    // Add to cache
    userViews.add(viewKey)

    // Increment view count in database
    switch (contentType) {
      case 'marketplace':
        await prisma.marketplaceOffer.update({
          where: { id: contentId },
          data: { views: { increment: 1 } }
        })
        break

      case 'serverAd':
        await prisma.serverAd.update({
          where: { id: contentId },
          data: { views: { increment: 1 } }
        })
        break

      case 'resource':
        await prisma.resource.update({
          where: { id: contentId },
          data: { views: { increment: 1 } }
        })
        break

      default:
        return NextResponse.json(
          { error: 'Invalid content type' },
          { status: 400 }
        )
    }

    return NextResponse.json({ 
      success: true, 
      newView: true,
      message: 'View recorded'
    })
  } catch (error) {
    console.error('Error recording view:', error)
    return NextResponse.json(
      { error: 'Failed to record view' },
      { status: 500 }
    )
  }
}
