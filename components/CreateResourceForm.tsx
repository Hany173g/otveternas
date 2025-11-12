'use client'

import { useState, ChangeEvent, FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import BBCodeToolbar from './BBCodeToolbar'

const categories = [
  { value: 'SCRIPTS', label: 'Scripts & Systems' },
  { value: 'MAPS', label: 'Maps & Regions' },
  { value: 'TOOLS', label: 'Tools & Utilities' },
  { value: 'ENGINES', label: 'Engines & Sources' },
  { value: 'TUTORIALS', label: 'Guides & Tutorials' },
  { value: 'ASSETS', label: 'Art & Audio Assets' },
]

const tierOptions = [
  { value: 'NONE', label: 'Free (No tier required)' },
  { value: 'BRONZE', label: 'Bronze Tier' },
  { value: 'SILVER', label: 'Silver Tier' },
  { value: 'GOLD', label: 'Gold Tier' },
]

export default function CreateResourceForm() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'SCRIPTS',
    downloadUrl: '',
    requiredTier: 'NONE',
    tags: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const tags = formData.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)

      const response = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          tags,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create resource')
        return
      }

      toast.success('Resource submitted successfully!')
      router.push(`/resources/${result.resource.id}`)
      router.refresh()
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <label htmlFor="title" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Resource Title *
        </label>
        <input
          id="title"
          name="title"
          required
          maxLength={120}
          value={formData.title}
          onChange={handleChange}
          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Advanced Lua Scripting Module"
        />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="category" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Category *
          </label>
          <select
            id="category"
            name="category"
            required
            value={formData.category}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="requiredTier" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Tier Requirement
          </label>
          <select
            id="requiredTier"
            name="requiredTier"
            value={formData.requiredTier}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {tierOptions.map((tier) => (
              <option key={tier.value} value={tier.value}>
                {tier.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="downloadUrl" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Download URL *
        </label>
        <input
          id="downloadUrl"
          name="downloadUrl"
          type="url"
          required
          value={formData.downloadUrl}
          onChange={handleChange}
          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="https://example.com/download/resource.zip"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Link to your resource file (GitHub release, Dropbox, Google Drive, etc.)
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Description *
        </label>
        <div className="border border-gray-300 dark:border-gray-700 rounded-lg overflow-hidden">
          <BBCodeToolbar textareaId="description" />
          <textarea
            id="description"
            name="description"
            rows={8}
            required
            value={formData.description}
            onChange={handleChange}
            className="w-full px-4 py-3 border-0 border-t border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm rounded-b-lg"
            placeholder="[b]What this resource does:[/b]&#10;&#10;Describe your resource here. You can use BBCode for formatting:&#10;[b]Bold[/b] [i]Italic[/i] [url=https://example.com]Links[/url]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="tags" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Tags (comma-separated)
        </label>
        <input
          id="tags"
          name="tags"
          value={formData.tags}
          onChange={handleChange}
          className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="lua, scripting, automation, npc"
        />
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Separate tags with commas (e.g., "lua, scripting, automation")
        </p>
      </div>

      <div className="flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => router.push('/resources')}
          className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Resource'}
        </button>
      </div>
    </form>
  )
}

