const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

// إنشاء slug من العنوان
function createSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '') // إزالة الرموز الخاصة
    .replace(/\s+/g, '-') // استبدال المسافات بـ -
    .replace(/-+/g, '-') // إزالة الـ - المتكررة
    .trim()
}

async function addSlugsToExistingAds() {
  try {
    console.log('🔄 Adding slugs to existing server ads...')
    
    // جلب كل الإعلانات
    const adsWithoutSlugs = await prisma.serverAd.findMany()

    console.log(`Found ${adsWithoutSlugs.length} ads without slugs`)

    for (const ad of adsWithoutSlugs) {
      let baseSlug = createSlug(ad.title)
      let slug = baseSlug
      let counter = 1

      // تحديث الإعلان بالـ slug الجديد
      try {
        await prisma.serverAd.update({
          where: { id: ad.id },
          data: { slug }
        })
      } catch (updateError) {
        console.log(`⚠️  Could not update ${ad.title}: ${updateError.message}`)
        continue
      }

      console.log(`✅ Updated "${ad.title}" with slug: "${slug}"`)
    }

    console.log('🎉 All slugs added successfully!')
  } catch (error) {
    console.error('❌ Error adding slugs:', error)
  } finally {
    await prisma.$disconnect()
  }
}

addSlugsToExistingAds()
