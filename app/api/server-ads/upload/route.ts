import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import { prisma } from '@/lib/prisma'

// 🔒 Tier validation - بس Silver و Gold يقدروا يرفعوا ملفات
function canUpload(userTier: string): boolean {
  return ['SILVER', 'GOLD'].includes(userTier)
}

// 📁 File validation
function validateFile(file: File, type: 'image' | 'video'): { valid: boolean; error?: string } {
  const maxSizes = {
    image: 5 * 1024 * 1024, // 5MB للصور
    video: 50 * 1024 * 1024 // 50MB للفيديو
  }

  const allowedTypes = {
    image: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
    video: ['video/mp4', 'video/webm', 'video/ogg']
  }

  if (file.size > maxSizes[type]) {
    return { 
      valid: false, 
      error: `File too large. Max size for ${type}: ${maxSizes[type] / 1024 / 1024}MB` 
    }
  }

  if (!allowedTypes[type].includes(file.type)) {
    return { 
      valid: false, 
      error: `Invalid file type. Allowed ${type} types: ${allowedTypes[type].join(', ')}` 
    }
  }

  return { valid: true }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // 🔒 التحقق من الـ user tier
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { donationTier: true }
    })

    if (!user || !canUpload(user.donationTier)) {
      return NextResponse.json({ 
        error: 'Access denied. Only Silver and Gold tier users can upload files.',
        requiredTier: 'SILVER or GOLD',
        currentTier: user?.donationTier || 'NONE'
      }, { status: 403 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File
    const fileType = formData.get('type') as 'image' | 'video'

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    if (!fileType || !['image', 'video'].includes(fileType)) {
      return NextResponse.json({ error: 'Invalid file type specified' }, { status: 400 })
    }

    // 📁 File validation
    const validation = validateFile(file, fileType)
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 })
    }

    // 📂 Create unique filename
    const timestamp = Date.now()
    const randomId = Math.random().toString(36).substring(2, 15)
    const extension = file.name.split('.').pop()
    const fileName = `${fileType}_${timestamp}_${randomId}.${extension}`

    // 📁 Create upload directory path
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'server-ads', fileType + 's')
    const filePath = join(uploadDir, fileName)

    // 💾 Save file
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Create directory if it doesn't exist
    const fs = require('fs')
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    await writeFile(filePath, buffer)

    // 🌐 Return public URL
    const publicUrl = `/uploads/server-ads/${fileType}s/${fileName}`

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName,
      fileSize: file.size,
      fileType: file.type,
      uploadedBy: session.user.id,
      uploadedAt: new Date().toISOString()
    }, { status: 200 })

  } catch (error) {
    console.error('Error uploading file:', error)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }
}
