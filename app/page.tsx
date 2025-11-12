import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Store, Heart, Download, Megaphone, MessageCircle } from 'lucide-react'
import DiscordWidget from '@/components/DiscordWidget'

export const metadata: Metadata = {
  title: 'OTV Community - Free Tibia Scripts, Maps & Resources',
  description: 'Free Tibia development resources: scripts, maps, tools, and engines. Active marketplace, forum, and server ads for the Tibia development community.',
  keywords: 'Tibia, OT server, Open Tibia, Tibia scripts, Tibia maps, Tibia tools, Tibia marketplace, Tibia resources, Tibia downloads, Tibia server ads, Tibia forum, TFS, OTX, Lua scripts, XML scripts',
}

export default function Home() {
  // Replace with your actual Discord server ID
  // You can find it in Discord Server Settings > Widget > Server ID
  const DISCORD_SERVER_ID = process.env.NEXT_PUBLIC_DISCORD_SERVER_ID || ''

  return (
    <div className="container mx-auto px-4 py-16">
      {/* SEO-optimized hero section */}
      <section className="text-center mb-16">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Free Tibia Development Resources & Modern Community Platform
        </h1>
        <p className="text-xl md:text-2xl text-gray-600 dark:text-gray-300 mb-4 max-w-3xl mx-auto">
          OTV Community: Free Tibia scripts, maps, tools, and resources for OT server developers.
        </p>
        <p className="text-lg text-gray-500 dark:text-gray-400 mb-8 max-w-2xl mx-auto">
          Join thousands of Tibia developers sharing scripts, maps, engines, and tools. Active marketplace, forum discussions, and server advertising platform.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link
            href="/marketplace"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            Shape the Marketplace
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/resources"
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
          >
            Forge New Worlds
            <Download className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
        <Link
          href="/marketplace"
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
        >
          <Store className="w-12 h-12 text-blue-600 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Marketplace</h2>
          <p className="text-gray-600 dark:text-gray-300">
            Commission systems, worlds, and experiences that redefine classic Tibia
          </p>
        </Link>

        <Link
          href="/donate"
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
        >
          <Heart className="w-12 h-12 text-red-600 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Donate</h2>
          <p className="text-gray-600 dark:text-gray-300">
            Fuel the vision with Bronze, Silver, and Gold patronage
          </p>
        </Link>

        <Link
          href="/resources"
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
        >
          <Download className="w-12 h-12 text-green-600 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Resources</h2>
          <p className="text-gray-600 dark:text-gray-300">
            Equip yourself with battle-tested scripts, tools, and art packs
          </p>
        </Link>

        <Link
          href="/server-ads"
          className="p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg hover:shadow-xl transition-shadow"
        >
          <Megaphone className="w-12 h-12 text-yellow-600 mb-4" />
          <h2 className="text-2xl font-bold mb-2">Server Ads</h2>
          <p className="text-gray-600 dark:text-gray-300">
            Spotlight bold worlds and rally new adventurers
          </p>
        </Link>
      </section>

      {/* Features section */}
      <section className="max-w-4xl mx-auto text-center md:text-left mb-16">
        <h2 className="text-3xl font-bold mb-4">What We Offer</h2>
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-2">Modern Platform</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Fast, responsive design with dark mode. Built for modern Tibia development workflows.
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-2">Free Resources</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Access thousands of free Tibia scripts, maps, tools, and engines. Community-driven content for all developers.
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-2">Active Marketplace</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Buy and sell custom systems, scripts, and services. Commission developers for unique projects.
            </p>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <h3 className="text-xl font-bold mb-2">Community Forum</h3>
            <p className="text-gray-600 dark:text-gray-300">
              Active discussions about Tibia development, world building, mechanics, and server management.
            </p>
          </div>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-lg border border-blue-200 dark:border-blue-800">
          <h3 className="text-2xl font-bold mb-3">Compatible with All Tibia Engines</h3>
          <p className="text-gray-700 dark:text-gray-200">
            Our resources work with TFS (The Forgotten Server), OTX, OTServ, and other popular Tibia engines. 
            Whether you're using Lua scripts, XML configurations, or C++ modifications, you'll find compatible resources here.
          </p>
        </div>
      </section>

      {/* Discord Community Section */}
      {DISCORD_SERVER_ID && (
        <section className="mt-16 max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-600/10 text-indigo-600 dark:text-indigo-400 text-sm font-semibold uppercase tracking-wide mb-4">
              <MessageCircle className="w-4 h-4" />
              Live Community
            </div>
            <h2 className="text-3xl font-bold mb-2">Join the Discord</h2>
            <p className="text-gray-600 dark:text-gray-300">
              Connect with developers, share builds, and collaborate in real-time
            </p>
          </div>
          <DiscordWidget serverId={DISCORD_SERVER_ID} className="w-full" />
        </section>
      )}
    </div>
  )
}

