const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function resetViews() {
  try {
    console.log('🔄 Resetting view counts to prevent fake views...')
    
    // حذف كل الـ VIEW reactions الموجودة (لو فيه)
    await prisma.reaction.deleteMany({
      where: {
        type: 'VIEW'
      }
    })

    // إعادة تعيين كل الـ view counts لـ 0
    await prisma.serverAd.updateMany({
      data: {
        views: 0
      }
    })

    console.log('✅ All view counts reset to 0')
    console.log('✅ All VIEW reactions cleared')
    console.log('🎉 Now views will be tracked properly - 1 per user!')
  } catch (error) {
    console.error('❌ Error resetting views:', error)
  } finally {
    await prisma.$disconnect()
  }
}

resetViews()
