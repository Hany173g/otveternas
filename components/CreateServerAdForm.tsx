'use client'

import { useState, ChangeEvent, FormEvent, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, X, Play, Image as ImageIcon } from 'lucide-react'
import toast from 'react-hot-toast'

export default function CreateServerAdForm() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    serverUrl: '',
    thumbnailUrl: '',
    videoUrl: '',
    scheduledAt: '',
    expiresAt: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [uploadedVideo, setUploadedVideo] = useState<string | null>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // 📁 Upload file function
  const uploadFile = async (file: File, type: 'image' | 'video'): Promise<string | null> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', type)

    try {
      const response = await fetch('/api/server-ads/upload', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Upload failed')
      }

      const result = await response.json()
      return result.url
    } catch (error) {
      console.error('Upload error:', error)
      toast.error(error instanceof Error ? error.message : 'Upload failed')
      return null
    }
  }

  // 🖼️ Handle image upload
  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const url = await uploadFile(file, 'image')
      if (url) {
        setUploadedImage(url)
        setFormData(prev => ({ ...prev, thumbnailUrl: url }))
        toast.success('Image uploaded successfully!')
      }
    } finally {
      setIsUploading(false)
    }
  }

  // 🎥 Handle video upload
  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const url = await uploadFile(file, 'video')
      if (url) {
        setUploadedVideo(url)
        setFormData(prev => ({ ...prev, videoUrl: url }))
        toast.success('Video uploaded successfully!')
      }
    } finally {
      setIsUploading(false)
    }
  }

  // 🗑️ Remove uploaded files
  const removeImage = () => {
    setUploadedImage(null)
    setFormData(prev => ({ ...prev, thumbnailUrl: '' }))
    if (imageInputRef.current) {
      imageInputRef.current.value = ''
    }
  }

  const removeVideo = () => {
    setUploadedVideo(null)
    setFormData(prev => ({ ...prev, videoUrl: '' }))
    if (videoInputRef.current) {
      videoInputRef.current.value = ''
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    
    // 🔍 Validation
    if (!formData.thumbnailUrl) {
      toast.error('Please upload a thumbnail image')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/server-ads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          scheduledAt: formData.scheduledAt || undefined,
          expiresAt: formData.expiresAt || undefined,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create server ad')
        return
      }

      toast.success('Server ad submitted for review!')
      router.push('/server-ads')
      router.refresh()
    } catch (error) {
      toast.error('An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="title" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Server Title
          </label>
          <input
            id="title"
            name="title"
            required
            maxLength={120}
            value={formData.title}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Legends of OTV - Season IV"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="serverUrl" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Server Website / Invite URL
          </label>
          <input
            id="serverUrl"
            name="serverUrl"
            type="url"
            required
            value={formData.serverUrl}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="https://otveterans.net/worlds/season4"
          />
        </div>
      </div>

      {/* 🖼️ Image Upload */}
      <div className="space-y-4">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Header Image *
        </label>
        
        {uploadedImage ? (
          <div className="relative">
            <img 
              src={uploadedImage} 
              alt="Uploaded thumbnail" 
              className="w-full h-48 object-cover rounded-lg border-2 border-green-500"
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <ImageIcon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-2">Upload your server banner</p>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isUploading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 mx-auto transition-colors"
            >
              <Upload className="w-4 h-4" />
              {isUploading ? 'Uploading...' : 'Choose Image'}
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              JPG, PNG, WebP up to 5MB. Recommended: 1280x720 (16:9 ratio)
            </p>
          </div>
        )}
      </div>

      {/* 🎥 Video Upload (Optional) */}
      <div className="space-y-4">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Promotional Video (Optional)
        </label>
        
        {uploadedVideo ? (
          <div className="relative">
            <video 
              src={uploadedVideo} 
              controls
              className="w-full h-48 object-cover rounded-lg border-2 border-green-500"
            />
            <button
              type="button"
              onClick={removeVideo}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              onChange={handleVideoUpload}
              className="hidden"
            />
            <Play className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400 mb-2">Upload a promotional video</p>
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={isUploading}
              className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 mx-auto transition-colors"
            >
              <Upload className="w-4 h-4" />
              {isUploading ? 'Uploading...' : 'Choose Video'}
            </button>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              MP4, WebM up to 50MB. Keep it short and engaging!
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="description" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
          Pitch your world
        </label>
        <textarea
          id="description"
          name="description"
          rows={6}
          required
          maxLength={2000}
          value={formData.description}
          onChange={handleChange}
          className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Describe your mechanics, eras, launch schedule, and what makes this experience redefine Tibia."
        />
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Mention rates, client version, core features, and why players should rally to your server.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <label htmlFor="scheduledAt" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Launch visibility (optional)
          </label>
          <input
            id="scheduledAt"
            name="scheduledAt"
            type="datetime-local"
            value={formData.scheduledAt}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Set a future date if you want the ad to appear closer to launch.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="expiresAt" className="block text-sm font-semibold text-gray-700 dark:text-gray-200">
            Expiration (optional)
          </label>
          <input
            id="expiresAt"
            name="expiresAt"
            type="datetime-local"
            value={formData.expiresAt}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            We will archive the ad after this timestamp.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => router.push('/server-ads')}
          className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Ad'}
        </button>
      </div>
    </form>
  )
}
