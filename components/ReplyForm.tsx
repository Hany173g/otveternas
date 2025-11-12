'use client'

import { useState, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Reply } from 'lucide-react'
import toast from 'react-hot-toast'
import BBCodeToolbar from './BBCodeToolbar'

interface ReplyFormProps {
  threadId: string
  categorySlug: string
  threadSlug: string
}

export default function ReplyForm({ threadId, categorySlug, threadSlug }: ReplyFormProps) {
  const router = useRouter()
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/forum/threads/${threadId}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to post reply')
        return
      }

      toast.success('Reply posted successfully!')
      setContent('')
      router.refresh()
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h2 className="text-2xl font-bold mb-4">Post a Reply</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="content" className="block text-sm font-medium mb-2">
            Your Reply (BBCode supported)
          </label>
          <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
            <BBCodeToolbar textareaId="content" />
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={6}
              required
              className="w-full px-4 py-2 border-0 border-t border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm rounded-b-lg"
              placeholder="Use BBCode: [b]bold[/b], [i]italic[/i], [url=...]links[/url]"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Reply className="w-5 h-5" />
          {isSubmitting ? 'Posting...' : 'Post Reply'}
        </button>
      </form>
    </div>
  )
}

