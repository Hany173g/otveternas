'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X, Upload, Image } from 'lucide-react'
import BBCodeToolbar from './BBCodeToolbar'
import toast from 'react-hot-toast'

const offerSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(200, 'Title must be less than 200 characters'),
  thumbnail: z.string().min(1, 'Image is required'),
  content: z.string().min(10, 'Content must be at least 10 characters'),
  downloadUrl: z.string().url('Please enter a valid URL').optional().or(z.literal('')),
  isFree: z.boolean().default(true),
  price: z.number().min(5, 'Minimum price is $5').max(500, 'Maximum price is $500').optional(),
})

type OfferForm = z.infer<typeof offerSchema>

interface CreateOfferModalProps {
  isOpen: boolean
  onClose: () => void
  onCreate: (title: string, thumbnail: string, content: string, downloadUrl: string, isFree: boolean, price?: number) => void
  isLoading: boolean
}

export default function CreateOfferModal({ isOpen, onClose, onCreate, isLoading }: CreateOfferModalProps) {
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string>('')
  const [isUploading, setIsUploading] = useState(false)
  const [isFree, setIsFree] = useState(true)
  
  
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<OfferForm>({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      isFree: true,
      price: undefined,
    },
  })

  if (!isOpen) return null

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const data = await response.json()
        setUploadedImageUrl(data.url)
        setValue('thumbnail', data.url)
        toast.success('Image uploaded successfully!')
      } else {
        const error = await response.json()
        toast.error(error.error || 'Failed to upload image')
      }
    } catch (error) {
      toast.error('Failed to upload image')
    } finally {
      setIsUploading(false)
    }
  }

  const onSubmit = (data: OfferForm) => {
    onCreate(data.title, data.thumbnail, data.content, data.downloadUrl || '', data.isFree, data.price)
    reset()
    setUploadedImageUrl('')
    setIsFree(true)
  }

  const handleClose = () => {
    reset()
    setUploadedImageUrl('')
    onClose()
  }

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose()
        }
      }}
    >
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Create New Offer</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
          <div>
            <label htmlFor="title" className="block text-sm font-medium mb-2">
              Title *
            </label>
            <input
              {...register('title')}
              type="text"
              id="title"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter offer title"
            />
            {errors.title && (
              <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">
              Product Image *
            </label>
            
            {/* Image Upload Area */}
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
              {uploadedImageUrl ? (
                <div className="space-y-4">
                  <img
                    src={uploadedImageUrl}
                    alt="Uploaded preview"
                    className="mx-auto max-h-48 rounded-lg object-cover"
                  />
                  <div className="flex justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedImageUrl('')
                        setValue('thumbnail', '')
                      }}
                      className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                    >
                      Remove
                    </button>
                    <label className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 transition-colors cursor-pointer">
                      Change Image
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={isUploading}
                      />
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    <Image className="w-6 h-6 text-gray-400" />
                  </div>
                  <div>
                    <label className="cursor-pointer">
                      <span className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors">
                        <Upload className="w-4 h-4" />
                        {isUploading ? 'Uploading...' : 'Upload Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={isUploading}
                      />
                    </label>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    PNG, JPG, WebP up to 5MB
                  </p>
                </div>
              )}
            </div>
            
            {/* Hidden input for form validation */}
            <input
              {...register('thumbnail')}
              type="hidden"
            />
            
            {errors.thumbnail && (
              <p className="text-red-500 text-sm mt-1">{errors.thumbnail.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="content" className="block text-sm font-medium mb-2">
              Content (BBCode) *
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden">
              <BBCodeToolbar textareaId="content" />
              <textarea
                {...register('content')}
                id="content"
                rows={10}
                className="w-full px-4 py-2 border-0 border-t border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm rounded-b-lg"
                placeholder="[b]Bold text[/b]&#10;[i]Italic text[/i]&#10;[url=https://example.com]Link[/url]&#10;&#10;Use BBCode to format your content..."
              />
            </div>
            {errors.content && (
              <p className="text-red-500 text-sm mt-1">{errors.content.message}</p>
            )}
          </div>

          {/* 🔗 Download URL */}
          <div>
            <label htmlFor="downloadUrl" className="block text-sm font-medium mb-2">
              Download URL (Script/Link) *
            </label>
            <input
              {...register('downloadUrl')}
              type="url"
              id="downloadUrl"
              placeholder="https://example.com/script.lua"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Link to your script, tool, or downloadable content
            </p>
            {errors.downloadUrl && (
              <p className="text-red-500 text-sm mt-1">{errors.downloadUrl.message}</p>
            )}
          </div>

          {/* 💰 Pricing Section */}
          <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <h3 className="text-lg font-semibold">Pricing</h3>
            
            {/* Free/Paid Toggle */}
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="pricing"
                  checked={isFree}
                  onChange={() => {
                    setIsFree(true)
                    setValue('isFree', true)
                  }}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-green-600 font-semibold">🆓 Free</span>
              </label>
              
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="pricing"
                  checked={!isFree}
                  onChange={() => {
                    setIsFree(false)
                    setValue('isFree', false)
                  }}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-blue-600 font-semibold">💰 Paid</span>
              </label>
            </div>

            {/* Price Input */}
            {!isFree && (
              <div>
                <label htmlFor="price" className="block text-sm font-medium mb-2">
                  Price (USD) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <input
                    {...register('price', { 
                      valueAsNumber: true,
                      required: !isFree ? 'Price is required for paid items' : false 
                    })}
                    type="number"
                    id="price"
                    min="5"
                    max="500"
                    step="0.01"
                    placeholder="5.00"
                    className="w-full pl-8 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">Minimum $5, Maximum $500</p>
                {errors.price && (
                  <p className="text-red-500 text-sm mt-1">{errors.price.message}</p>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating...' : 'Create Offer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

