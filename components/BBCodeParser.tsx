'use client'

import React from 'react'

interface BBCodeParserProps {
  content: string
  className?: string
}

export default function BBCodeParser({ content, className = '' }: BBCodeParserProps) {
  const parseBBCode = (text: string): React.ReactNode[] => {
    if (!text) return []

    // Simple recursive parser
    const parse = (str: string, depth = 0): React.ReactNode[] => {
      if (depth > 50) return [str] // Prevent infinite recursion

      const parts: React.ReactNode[] = []
      const tagRegex = /\[(\/?)([a-z]+)(?:=([^\]]+))?\]/gi
      let lastIndex = 0
      let match

      while ((match = tagRegex.exec(str)) !== null) {
        const [fullMatch, isClosing, tagName, attrValue] = match
        const matchIndex = match.index

        // Add text before the tag
        if (matchIndex > lastIndex) {
          const textBefore = str.substring(lastIndex, matchIndex)
          if (textBefore) {
            parts.push(textBefore)
          }
        }

        if (isClosing) {
          // For closing tags, we'll handle them in the opening tag logic
          // Just add the closing tag as text for now (will be handled by opening tag)
          parts.push(fullMatch)
        } else {
          // Find matching closing tag
          const tagNameLower = tagName.toLowerCase()
          const closingTag = `[/${tagNameLower}]`
          const closingIndex = str.indexOf(closingTag, matchIndex + fullMatch.length)

          if (closingIndex !== -1) {
            // Found matching closing tag
            const innerContent = str.substring(matchIndex + fullMatch.length, closingIndex)
            const attrs = parseAttributes(attrValue, tagNameLower)

            // Recursively parse inner content
            const innerParsed = parse(innerContent, depth + 1)
            const element = renderBBTag(tagNameLower, attrs, innerParsed)

            parts.push(element)
            lastIndex = closingIndex + closingTag.length
            continue
          } else {
            // No closing tag found, treat as self-closing or invalid
            parts.push(fullMatch)
          }
        }

        lastIndex = matchIndex + fullMatch.length
      }

      // Add remaining text
      if (lastIndex < str.length) {
        const remainingText = str.substring(lastIndex)
        if (remainingText) {
          parts.push(remainingText)
        }
      }

      return parts.length > 0 ? parts : [str]
    }

    return parse(text)
  }

  const parseAttributes = (attrValue: string | undefined, tagName: string): Record<string, string> => {
    const attrs: Record<string, string> = {}
    if (!attrValue) return attrs

    const trimmedValue = attrValue.trim()
    if (trimmedValue.includes('=')) {
      const [key, ...valueParts] = trimmedValue.split('=')
      const value = valueParts.join('=').replace(/['"]/g, '')
      if (key) {
        attrs[key.trim()] = value
      }
    } else {
      // For tags like [color=red], the value is the attribute
      attrs[tagName] = trimmedValue.replace(/['"]/g, '')
    }

    return attrs
  }

  const renderBBTag = (
    tag: string,
    attrs: Record<string, string>,
    children: React.ReactNode[]
  ): React.ReactNode => {
    const key = `bbcode-${tag}-${Date.now()}-${Math.random()}`
    const content = children.length > 0 ? children : null

    switch (tag.toLowerCase()) {
      case 'b':
      case 'bold':
        return <strong key={key}>{content}</strong>

      case 'i':
      case 'italic':
        return <em key={key}>{content}</em>

      case 'u':
      case 'underline':
        return <u key={key}>{content}</u>

      case 's':
      case 'strike':
        return <s key={key}>{content}</s>

      case 'color':
        const color = attrs.color || attrs[tag] || '#000000'
        return (
          <span key={key} style={{ color }}>
            {content}
          </span>
        )

      case 'size':
        const size = attrs.size || attrs[tag] || '14px'
        const fontSize = size.includes('px') ? size : `${size}px`
        return (
          <span key={key} style={{ fontSize }}>
            {content}
          </span>
        )

      case 'url':
        const url = attrs.url || attrs[tag] || (typeof content === 'string' ? content : '')
        return (
          <a
            key={key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
          >
            {content}
          </a>
        )

      case 'img':
      case 'image':
        const imgUrl = attrs.url || attrs.src || attrs[tag] || (typeof content === 'string' ? content : '')
        return (
          <img
            key={key}
            src={imgUrl}
            alt=""
            className="max-w-full h-auto rounded-lg my-4"
            loading="lazy"
          />
        )

      case 'code':
        return (
          <code key={key} className="bg-gray-100 dark:bg-gray-800 p-2 rounded font-mono text-sm block my-2">
            {content}
          </code>
        )

      case 'quote':
        return (
          <blockquote key={key} className="border-l-4 border-gray-300 dark:border-gray-600 pl-4 italic my-4">
            {content}
          </blockquote>
        )

      case 'list':
      case 'ul':
        return (
          <ul key={key} className="list-disc list-inside my-2">
            {content}
          </ul>
        )

      case 'ol':
        return (
          <ol key={key} className="list-decimal list-inside my-2">
            {content}
          </ol>
        )

      case 'li':
        return (
          <li key={key} className="my-1">
            {content}
          </li>
        )

      case 'br':
        return <br key={key} />

      case 'center':
        return (
          <div key={key} className="text-center">
            {content}
          </div>
        )

      case 'left':
        return (
          <div key={key} className="text-left">
            {content}
          </div>
        )

      case 'right':
        return (
          <div key={key} className="text-right">
            {content}
          </div>
        )

      default:
        return <span key={key}>{content}</span>
    }
  }

  const parsedContent = parseBBCode(content)

  return (
    <div className={`bbcode-content ${className}`}>
      {parsedContent.map((part, index) => (
        <React.Fragment key={`bbcode-part-${index}`}>{part}</React.Fragment>
      ))}
    </div>
  )
}
