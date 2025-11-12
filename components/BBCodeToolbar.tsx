'use client'

import { useState, useRef } from 'react'
import { 
  Bold, 
  Italic, 
  Underline, 
  Link, 
  Image, 
  Code, 
  Quote, 
  List, 
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react'

interface BBCodeToolbarProps {
  textareaId?: string
  onInsert?: (bbcode: string) => void
}

export default function BBCodeToolbar({ textareaId, onInsert }: BBCodeToolbarProps) {
  const [showUrlInput, setShowUrlInput] = useState(false)
  const [showImageInput, setShowImageInput] = useState(false)
  const [showColorInput, setShowColorInput] = useState(false)
  const [showSizeInput, setShowSizeInput] = useState(false)
  const urlInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const colorInputRef = useRef<HTMLInputElement>(null)
  const sizeInputRef = useRef<HTMLInputElement>(null)

  const insertBBCode = (openTag: string, closeTag: string = '') => {
    if (onInsert) {
      onInsert(`${openTag}${closeTag}`)
      return
    }

    if (!textareaId) return

    const textarea = document.getElementById(textareaId) as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = textarea.value.substring(start, end)
    const beforeText = textarea.value.substring(0, start)
    const afterText = textarea.value.substring(end)

    const newText = `${beforeText}${openTag}${selectedText}${closeTag}${afterText}`
    textarea.value = newText
    textarea.focus()

    // Set cursor position after the inserted BBCode
    const newCursorPos = start + openTag.length + selectedText.length + closeTag.length
    textarea.setSelectionRange(newCursorPos, newCursorPos)

    // Trigger input event for React controlled components
    const event = new Event('input', { bubbles: true })
    textarea.dispatchEvent(event)
  }

  const handleUrl = () => {
    if (showUrlInput) {
      const url = urlInputRef.current?.value || ''
      const text = prompt('Link text (leave empty to use URL):', url) || url
      if (url) {
        insertBBCode(`[url=${url}]`, `[/url]`)
        if (text !== url) {
          // Replace the URL with the text
          const textarea = document.getElementById(textareaId || '') as HTMLTextAreaElement
          if (textarea) {
            const start = textarea.selectionStart
            const before = textarea.value.substring(0, start - url.length - 6)
            const after = textarea.value.substring(start)
            textarea.value = `${before}[url=${url}]${text}[/url]${after}`
            textarea.focus()
            textarea.setSelectionRange(start - url.length - 6 + 5 + url.length + 6 + text.length, start - url.length - 6 + 5 + url.length + 6 + text.length)
            const event = new Event('input', { bubbles: true })
            textarea.dispatchEvent(event)
          }
        }
      }
      setShowUrlInput(false)
      urlInputRef.current!.value = ''
    } else {
      setShowUrlInput(true)
      setTimeout(() => urlInputRef.current?.focus(), 0)
    }
  }

  const handleImage = () => {
    if (showImageInput) {
      const url = imageInputRef.current?.value || ''
      if (url) {
        insertBBCode(`[img]${url}[/img]`, '')
      }
      setShowImageInput(false)
      imageInputRef.current!.value = ''
    } else {
      setShowImageInput(true)
      setTimeout(() => imageInputRef.current?.focus(), 0)
    }
  }

  const handleColor = () => {
    if (showColorInput) {
      const color = colorInputRef.current?.value || '#000000'
      insertBBCode(`[color=${color}]`, `[/color]`)
      setShowColorInput(false)
    } else {
      setShowColorInput(true)
      setTimeout(() => colorInputRef.current?.focus(), 0)
    }
  }

  const handleSize = () => {
    if (showSizeInput) {
      const size = sizeInputRef.current?.value || '12'
      insertBBCode(`[size=${size}]`, `[/size]`)
      setShowSizeInput(false)
      sizeInputRef.current!.value = ''
    } else {
      setShowSizeInput(true)
      setTimeout(() => sizeInputRef.current?.focus(), 0)
    }
  }

  return (
    <div className="border border-gray-300 dark:border-gray-600 rounded-t-lg bg-gray-50 dark:bg-gray-800 p-2 flex flex-wrap items-center gap-1">
      {/* Text Formatting */}
      <button
        type="button"
        onClick={() => insertBBCode('[b]', '[/b]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="Bold"
      >
        <Bold className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => insertBBCode('[i]', '[/i]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="Italic"
      >
        <Italic className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => insertBBCode('[u]', '[/u]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="Underline"
      >
        <Underline className="w-4 h-4" />
      </button>

      <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />

      {/* Links and Images */}
      <div className="relative">
        <button
          type="button"
          onClick={handleUrl}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title="Insert Link"
        >
          <Link className="w-4 h-4" />
        </button>
        {showUrlInput && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-lg p-2 z-10">
            <input
              ref={urlInputRef}
              type="url"
              placeholder="Enter URL"
              className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleUrl()
                } else if (e.key === 'Escape') {
                  setShowUrlInput(false)
                }
              }}
              onBlur={() => setTimeout(() => setShowUrlInput(false), 200)}
            />
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={handleImage}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title="Insert Image"
        >
          <Image className="w-4 h-4" />
        </button>
        {showImageInput && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-lg p-2 z-10">
            <input
              ref={imageInputRef}
              type="url"
              placeholder="Image URL"
              className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleImage()
                } else if (e.key === 'Escape') {
                  setShowImageInput(false)
                }
              }}
              onBlur={() => setTimeout(() => setShowImageInput(false), 200)}
            />
          </div>
        )}
      </div>

      <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />

      {/* Code and Quote */}
      <button
        type="button"
        onClick={() => insertBBCode('[code]', '[/code]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="Code Block"
      >
        <Code className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => insertBBCode('[quote]', '[/quote]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="Quote"
      >
        <Quote className="w-4 h-4" />
      </button>

      <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />

      {/* Lists */}
      <button
        type="button"
        onClick={() => insertBBCode('[list]', '[/list]')}
        className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        title="List"
      >
        <List className="w-4 h-4" />
      </button>

      <div className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />

      {/* Text Styling */}
      <div className="relative">
        <button
          type="button"
          onClick={handleColor}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title="Text Color"
        >
          <Type className="w-4 h-4" />
        </button>
        {showColorInput && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-lg p-2 z-10">
            <input
              ref={colorInputRef}
              type="color"
              defaultValue="#000000"
              className="w-full h-8 border border-gray-300 dark:border-gray-600 rounded cursor-pointer"
              onBlur={() => setTimeout(() => setShowColorInput(false), 200)}
            />
            <button
              type="button"
              onClick={handleColor}
              className="mt-2 w-full px-2 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
            >
              Apply
            </button>
          </div>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={handleSize}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title="Text Size"
        >
          <Type className="w-4 h-4" />
        </button>
        {showSizeInput && (
          <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded shadow-lg p-2 z-10">
            <input
              ref={sizeInputRef}
              type="number"
              placeholder="Size (px)"
              min="8"
              max="72"
              defaultValue="12"
              className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-sm w-20"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleSize()
                } else if (e.key === 'Escape') {
                  setShowSizeInput(false)
                }
              }}
              onBlur={() => setTimeout(() => setShowSizeInput(false), 200)}
            />
          </div>
        )}
      </div>
    </div>
  )
}

