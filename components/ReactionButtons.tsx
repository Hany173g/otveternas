'use client'

import { useState, useEffect } from 'react'
import { ThumbsUp, ThumbsDown } from 'lucide-react'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'

interface ReactionButtonsProps {
  contentType: 'marketplace' | 'serverAd' | 'resource'
  contentId: string
  className?: string
}

interface ReactionData {
  likes: number
  dislikes: number
  userReaction: 'LIKE' | 'DISLIKE' | null
}

export default function ReactionButtons({ 
  contentType, 
  contentId, 
  className = '' 
}: ReactionButtonsProps) {
  const { data: session } = useSession()
  const [reactions, setReactions] = useState<ReactionData>({
    likes: 0,
    dislikes: 0,
    userReaction: null
  })
  const [loading, setLoading] = useState(false)

  // Fetch initial reaction data
  useEffect(() => {
    fetchReactions()
  }, [contentType, contentId])

  const fetchReactions = async () => {
    try {
      const response = await fetch(
        `/api/reactions?contentType=${contentType}&contentId=${contentId}`
      )
      
      if (response.ok) {
        const data = await response.json()
        setReactions(data)
      }
    } catch (error) {
      console.error('Failed to fetch reactions:', error)
    }
  }

  const handleReaction = async (reactionType: 'LIKE' | 'DISLIKE') => {
    if (loading) return
    
    // منع غير المسجلين من الـ like
    if (!session) {
      toast.error('You must be logged in to react')
      return
    }

    setLoading(true)
    
    try {
      const response = await fetch('/api/reactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentType,
          contentId,
          reactionType
        })
      })

      if (response.ok) {
        const result = await response.json()
        
        // Update local state based on the action
        setReactions(prev => {
          const newReactions = { ...prev }
          
          // Remove previous reaction counts
          if (prev.userReaction === 'LIKE') {
            newReactions.likes = Math.max(0, prev.likes - 1)
          } else if (prev.userReaction === 'DISLIKE') {
            newReactions.dislikes = Math.max(0, prev.dislikes - 1)
          }
          
          // Add new reaction count
          if (result.reactionType === 'LIKE') {
            newReactions.likes += 1
            newReactions.userReaction = 'LIKE'
          } else if (result.reactionType === 'DISLIKE') {
            newReactions.dislikes += 1
            newReactions.userReaction = 'DISLIKE'
          } else {
            newReactions.userReaction = null
          }
          
          return newReactions
        })

        // Show appropriate message
        if (result.action === 'removed') {
          toast.success('Reaction removed')
        } else if (result.action === 'updated') {
          toast.success('Reaction updated')
        } else {
          toast.success('Reaction added')
        }
      } else {
        toast.error('Failed to update reaction')
      }
    } catch (error) {
      console.error('Error updating reaction:', error)
      toast.error('Failed to update reaction')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <button
        onClick={() => handleReaction('LIKE')}
        disabled={loading || !session}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
          reactions.userReaction === 'LIKE'
            ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
        } ${loading || !session ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}`}
        title={!session ? 'Login to react' : ''}
      >
        <ThumbsUp className="w-4 h-4" />
        <span className="font-medium">{reactions.likes}</span>
      </button>

      <button
        onClick={() => handleReaction('DISLIKE')}
        disabled={loading || !session}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
          reactions.userReaction === 'DISLIKE'
            ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
        } ${loading || !session ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'}`}
        title={!session ? 'Login to react' : ''}
      >
        <ThumbsDown className="w-4 h-4" />
        <span className="font-medium">{reactions.dislikes}</span>
      </button>

      {!session && (
        <span className="text-sm text-red-500 dark:text-red-400 font-medium">
          🔒 Login required to react
        </span>
      )}
    </div>
  )
}
