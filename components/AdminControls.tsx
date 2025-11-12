
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Edit, Trash2, Eye, EyeOff, Save, X } from 'lucide-react'
import toast from 'react-hot-toast'

interface AdminControlsProps {
  type: 'resource' | 'offer' | 'thread'
  id: string
  currentData?: {
    title?: string
    description?: string
    content?: string
    thumbnail?: string
    category?: string
    downloadUrl?: string
    requiredTier?: string
    tags?: string[]
    status?: string
    locked?: boolean
    pinned?: boolean
  }
}

export default function AdminControls({ type, id, currentData }: AdminControlsProps) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isHiding, setIsHiding] = useState(false)
  const [formData, setFormData] = useState(currentData || {})
  
  // Update formData when currentData changes
  useEffect(() => {
    if (currentData) {
      setFormData(currentData)
    }
  }, [currentData])

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete this ${type}? This action cannot be undone.`)) {
      return
    }

    setIsDeleting(true)
    try {
      let apiPath = ''
      let redirectPath = ''
      
      if (type === 'resource') {
        apiPath = `/api/admin/resources/${id}`
        redirectPath = '/resources'
      } else if (type === 'offer') {
        apiPath = `/api/admin/offers/${id}`
        redirectPath = '/marketplace'
      } else if (type === 'thread') {
        apiPath = `/api/admin/forum/threads/${id}`
        redirectPath = '/forum'
      }

      const response = await fetch(apiPath, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || `Failed to delete ${type}`)
        return
      }

      const typeName = type === 'resource' ? 'Resource' : type === 'offer' ? 'Offer' : 'Thread'
      toast.success(`${typeName} deleted successfully`)
      router.push(redirectPath)
      router.refresh()
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleHide = async () => {
    setIsHiding(true)
    try {
      if (type === 'offer') {
        const isCurrentlyHidden = currentData?.status === 'REJECTED' || currentData?.status === 'CLOSED'
        const newStatus = isCurrentlyHidden ? 'ACTIVE' : 'REJECTED'

        const response = await fetch(`/api/admin/posts`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'offer',
            id,
            status: newStatus,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          toast.error(result.error || `Failed to ${isCurrentlyHidden ? 'unhide' : 'hide'} offer`)
          return
        }

        toast.success(`Offer ${isCurrentlyHidden ? 'unhidden' : 'hidden'} successfully`)
      } else if (type === 'resource') {
        // For resources, use hidden field
        const isCurrentlyHidden = (currentData as any)?.hidden === true
        const newHidden = !isCurrentlyHidden

        const response = await fetch(`/api/admin/resources/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            hidden: newHidden,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          toast.error(result.error || `Failed to ${isCurrentlyHidden ? 'unhide' : 'hide'} resource`)
          return
        }

        toast.success(`Resource ${isCurrentlyHidden ? 'unhidden' : 'hidden'} successfully`)
      } else if (type === 'thread') {
        // For threads, use locked field to hide
        const isCurrentlyLocked = currentData?.locked === true
        const newLocked = !isCurrentlyLocked

        const response = await fetch(`/api/admin/forum/threads/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            locked: newLocked,
          }),
        })

        const result = await response.json()

        if (!response.ok) {
          toast.error(result.error || `Failed to ${isCurrentlyLocked ? 'unlock' : 'lock'} thread`)
          return
        }

        toast.success(`Thread ${isCurrentlyLocked ? 'unlocked' : 'locked'} successfully`)
      }

      router.refresh()
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setIsHiding(false)
    }
  }

  const handleSave = async () => {
    try {
      let apiPath = ''
      
      if (type === 'resource') {
        apiPath = `/api/admin/resources/${id}`
      } else if (type === 'offer') {
        apiPath = `/api/admin/offers/${id}`
      } else if (type === 'thread') {
        apiPath = `/api/admin/forum/threads/${id}`
      }

      const response = await fetch(apiPath, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || `Failed to update ${type}`)
        return
      }

      const typeName = type === 'resource' ? 'Resource' : type === 'offer' ? 'Offer' : 'Thread'
      toast.success(`${typeName} updated successfully`)
      setIsEditing(false)
      router.refresh()
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  if (isEditing) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-6">
        <h3 className="text-lg font-bold mb-4">Edit {type === 'resource' ? 'Resource' : type === 'offer' ? 'Offer' : 'Thread'}</h3>
        <div className="space-y-4">
          {type === 'resource' ? (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Description (BBCode supported)</label>
                <textarea
                  value={formData.description || ''}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 font-mono text-sm"
                  placeholder="Use BBCode: [b]bold[/b], [i]italic[/i], [url=...]links[/url]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Download URL</label>
                <input
                  type="url"
                  value={formData.downloadUrl || ''}
                  onChange={(e) => setFormData({ ...formData, downloadUrl: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Category</label>
                  <select
                    value={formData.category || ''}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                  >
                    <option value="SCRIPTS">Scripts & Systems</option>
                    <option value="MAPS">Maps & Regions</option>
                    <option value="TOOLS">Tools & Utilities</option>
                    <option value="ENGINES">Engines & Sources</option>
                    <option value="TUTORIALS">Guides & Tutorials</option>
                    <option value="ASSETS">Art & Audio Assets</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Required Tier</label>
                  <select
                    value={formData.requiredTier || 'NONE'}
                    onChange={(e) => setFormData({ ...formData, requiredTier: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                  >
                    <option value="NONE">Free</option>
                    <option value="BRONZE">Bronze</option>
                    <option value="SILVER">Silver</option>
                    <option value="GOLD">Gold</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={Array.isArray(formData.tags) ? formData.tags.join(', ') : ''}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    tags: e.target.value.split(',').map(t => t.trim()).filter(t => t.length > 0)
                  })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                  placeholder="lua, scripting, automation"
                />
              </div>
            </>
          ) : type === 'offer' ? (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Thumbnail URL</label>
                <input
                  type="url"
                  value={formData.thumbnail || ''}
                  onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Content</label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 font-mono text-sm"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={formData.title || ''}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Content (BBCode supported)</label>
                <textarea
                  value={formData.content || ''}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={10}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 font-mono text-sm"
                  placeholder="Use BBCode: [b]bold[/b], [i]italic[/i], [url=...]links[/url]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="locked"
                    checked={formData.locked || false}
                    onChange={(e) => setFormData({ ...formData, locked: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="locked" className="text-sm font-medium">Locked</label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="pinned"
                    checked={formData.pinned || false}
                    onChange={(e) => setFormData({ ...formData, pinned: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="pinned" className="text-sm font-medium">Pinned</label>
                </div>
              </div>
            </>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
            <button
              onClick={() => {
                setIsEditing(false)
                setFormData(currentData || {})
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
              Cancel
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-red-800 dark:text-red-200">Admin Controls</span>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsEditing(true)}
            className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            title="Edit"
          >
            <Edit className="w-4 h-4" />
            Edit
          </button>
          <button
            onClick={handleHide}
            disabled={isHiding}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors text-sm disabled:opacity-50 ${
              (type === 'offer' && (currentData?.status === 'REJECTED' || currentData?.status === 'CLOSED')) ||
              (type === 'resource' && (currentData as any)?.hidden === true) ||
              (type === 'thread' && currentData?.locked === true)
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-yellow-600 text-white hover:bg-yellow-700'
            }`}
            title={
              (type === 'offer' && (currentData?.status === 'REJECTED' || currentData?.status === 'CLOSED')) ||
              (type === 'resource' && (currentData as any)?.hidden === true) ||
              (type === 'thread' && currentData?.locked === true)
                ? (type === 'thread' ? 'Unlock' : 'Unhide')
                : (type === 'thread' ? 'Lock' : 'Hide')
            }
          >
            {(type === 'offer' && (currentData?.status === 'REJECTED' || currentData?.status === 'CLOSED')) ||
            (type === 'resource' && (currentData as any)?.hidden === true) ||
            (type === 'thread' && currentData?.locked === true) ? (
              <Eye className="w-4 h-4" />
            ) : (
              <EyeOff className="w-4 h-4" />
            )}
            {(type === 'offer' && (currentData?.status === 'REJECTED' || currentData?.status === 'CLOSED')) ||
            (type === 'resource' && (currentData as any)?.hidden === true) ||
            (type === 'thread' && currentData?.locked === true)
              ? (type === 'thread' ? 'Unlock' : 'Unhide')
              : (type === 'thread' ? 'Lock' : 'Hide')}
          </button>
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex items-center gap-2 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm disabled:opacity-50"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

