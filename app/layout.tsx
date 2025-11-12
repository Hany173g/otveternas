import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { Toaster } from 'react-hot-toast'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'] })

const baseUrl = process.env.NEXTAUTH_URL || 'https://otveterans.net'

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: 'OTV Community - Tibia Development Resources & Marketplace',
    template: '%s | OTV Community',
  },
  description: 'The modern Tibia development community. Free scripts, maps, tools, and resources for OT servers. Marketplace for custom systems, server ads, and active forum discussions.',
  keywords: [
    'Tibia',
    'OT server',
    'Open Tibia',
    'Tibia development',
    'Tibia scripts',
    'Tibia maps',
    'Tibia tools',
    'Tibia marketplace',
    'Tibia resources',
    'Tibia downloads',
    'Tibia server ads',
    'Tibia forum',
    'game development',
    'Lua scripts',
    'XML scripts',
    'TFS',
    'OTX',
    'OTServ',
    'Tibia engine',
  ].join(', '),
  authors: [{ name: 'OTV Community', url: baseUrl }],
  creator: 'OTV Community',
  publisher: 'OTV Community',
  alternates: {
    canonical: baseUrl,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: baseUrl,
    siteName: 'OTV Community',
    title: 'OTV Community - Modern Tibia Development Platform',
    description: 'Free Tibia scripts, maps, tools, and resources. Marketplace for custom systems and server ads. Active community forum for OT developers.',
    images: [
      {
        url: `${baseUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: 'OTV Community - Tibia Development Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OTV Community - Tibia Development Resources & Marketplace',
    description: 'Free Tibia scripts, maps, tools, and resources. Marketplace, forum, and server ads for the Tibia development community.',
    images: [`${baseUrl}/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
}

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'OTV Community',
  url: process.env.NEXTAUTH_URL || 'https://otveterans.net',
  logo: `${process.env.NEXTAUTH_URL || 'https://otveterans.net'}/logo.png`,
  description: 'Modern Tibia development community with free resources, marketplace, and active forum',
  sameAs: [
    // Add your social media links here
  ],
}

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'OTV Community',
  url: process.env.NEXTAUTH_URL || 'https://otveterans.net',
  description: 'Free Tibia scripts, maps, tools, and resources for the Tibia development community.',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${process.env.NEXTAUTH_URL || 'https://otveterans.net'}/marketplace?search={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
      </head>
      <body className={inter.className}>
        <Providers>
          <ThemeProvider>
            <div className="min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-grow">
                {children}
              </main>
              <Footer />
            </div>
            <Toaster position="top-right" />
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  )
}

