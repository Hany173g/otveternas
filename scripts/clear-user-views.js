const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function clearUserViews() {
  try {
    console.log('🔄 Clearing VIEW reactions for current user...')
    
    // حذف كل الـ VIEW reactions (عشان نختبر الـ view tracking)
    const result = await prisma.reaction.deleteMany({
      where: {
        type: 'VIEW'
      }
    })

    console.log(`✅ Cleared ${result.count} VIEW reactions`)
    console.log('🎉 Now you can test view tracking again!')
  } catch (error) {
    console.error('❌ Error clearing views:', error)
  } finally {
    await prisma.$disconnect()
  }
}

clearUserViews()
