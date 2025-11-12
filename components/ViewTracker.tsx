'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface ViewTrackerProps {
  contentType: 'marketplace' | 'serverAd'
  contentId: string
}

export default function ViewTracker({ contentType, contentId }: ViewTrackerProps) {
  const { data: session } = useSession()

  useEffect(() => {
    // Only track views for logged in users
    if (!session?.user?.id) return

    const trackView = async () => {
      try {
        const response = await fetch('/api/track-view', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contentType,
            contentId,
          }),
        })

        if (response.ok) {
          console.log('✅ View tracked successfully')
        }
      } catch (error) {
        console.error('❌ Error tracking view:', error)
      }
    }

    // Track view after a small delay to ensure page is loaded
    const timer = setTimeout(trackView, 1000)
    
    return () => clearTimeout(timer)
  }, [contentType, contentId, session?.user?.id])

  return null // This component doesn't render anything
}