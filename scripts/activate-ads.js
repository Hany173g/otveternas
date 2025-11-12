const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function activateAllAds() {
  try {
    console.log('🔄 Activating all server ads...')
    
    const result = await prisma.serverAd.updateMany({
      where: {
        status: 'PENDING'
      },
      data: {
        status: 'ACTIVE'
      }
    })

    console.log(`✅ Activated ${result.count} server ads`)
  } catch (error) {
    console.error('❌ Error activating ads:', error)
  } finally {
    await prisma.$disconnect()
  }
}

activateAllAds()
