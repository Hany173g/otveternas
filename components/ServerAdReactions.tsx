'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import toast from 'react-hot-toast'

interface ServerAdReactionsProps {
  adId: string
  initialLikes: number
  initialDislikes: number
  canReact: boolean
}

export default function ServerAdReactions({ 
  adId, 
  initialLikes, 
  initialDislikes, 
  canReact 
}: ServerAdReactionsProps) {
  const { data: session } = useSession()
  const [likes, setLikes] = useState(initialLikes)
  const [dislikes, setDislikes] = useState(initialDislikes)
  const [userReaction, setUserReaction] = useState<'LIKE' | 'DISLIKE' | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Fetch user's current reaction on component mount
  useEffect(() => {
    if (session?.user) {
      fetchUserReaction()
    }
  }, [session?.user, adId])

  const fetchUserReaction = async () => {
    try {
      const response = await fetch(`/api/reactions/user?contentType=serverAd&contentId=${adId}`)
      if (response.ok) {
        const result = await response.json()
        setUserReaction(result.reaction?.type || null)
      }
    } catch (error) {
      console.error('Error fetching user reaction:', error)
    }
  }

  const handleReaction = async (type: 'LIKE' | 'DISLIKE') => {
    if (!session?.user) {
      toast.error('Please login to react to this ad')
      return
    }

    if (isLoading) return

    setIsLoading(true)

    try {
      const response = await fetch('/api/reactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contentType: 'serverAd',
          contentId: adId,
          reactionType: type
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to react')
      }

      const result = await response.json()

      // Update local state based on response
      if (result.action === 'added') {
        if (type === 'LIKE') {
          setLikes(prev => prev + 1)
          if (userReaction === 'DISLIKE') {
            setDislikes(prev => prev - 1)
          }
        } else {
          setDislikes(prev => prev + 1)
          if (userReaction === 'LIKE') {
            setLikes(prev => prev - 1)
          }
        }
        setUserReaction(type)
        toast.success(`${type === 'LIKE' ? 'Liked' : 'Disliked'} successfully!`)
      } else if (result.action === 'removed') {
        if (type === 'LIKE') {
          setLikes(prev => prev - 1)
        } else {
          setDislikes(prev => prev - 1)
        }
        setUserReaction(null)
        toast.success('Reaction removed')
      }

    } catch (error) {
      console.error('Error reacting:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to react')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-6">
      <button 
        onClick={() => handleReaction('LIKE')}
        disabled={!canReact || isLoading}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
          userReaction === 'LIKE'
            ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
            : 'border-green-200 hover:bg-green-50 dark:border-green-700 dark:hover:bg-green-900/20'
        } ${!canReact ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className="text-green-600">👍</span>
        <span className="font-semibold text-green-600">{likes}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {isLoading && userReaction !== 'LIKE' ? 'Loading...' : 'Like'}
        </span>
      </button>
      
      <button 
        onClick={() => handleReaction('DISLIKE')}
        disabled={!canReact || isLoading}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
          userReaction === 'DISLIKE'
            ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
            : 'border-red-200 hover:bg-red-50 dark:border-red-700 dark:hover:bg-red-900/20'
        } ${!canReact ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className="text-red-600">👎</span>
        <span className="font-semibold text-red-600">{dislikes}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {isLoading && userReaction !== 'DISLIKE' ? 'Loading...' : 'Dislike'}
        </span>
      </button>
    </div>
  )
}
