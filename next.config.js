/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['localhost', 'otveterans.net'],
    formats: ['image/avif', 'image/webp'],
  },
  // SEO optimizations
  compress: true,
  poweredByHeader: false,
  // Generate static pages for better SEO
  generateEtags: true,
  // Optimize fonts
  optimizeFonts: true,
}

module.exports = nextConfig
