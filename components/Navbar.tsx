'use client'

import Link from 'next/link'
import { useTheme } from 'next-themes'
import { Moon, Sun, Menu, X, Store, Heart, Download, Megaphone, MessageCircle, User, LogOut, LogIn, ShoppingCart, Package } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useSession, signOut } from 'next-auth/react'
import { useCartCount } from '@/hooks/useCartCount'

export default function Navbar() {
  const [mounted, setMounted] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const { data: session } = useSession()
  const { cartCount } = useCartCount()

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            OTV Community
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <Link href="/marketplace" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <Store className="w-5 h-5" />
              Marketplace
            </Link>
            <Link href="/donate" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <Heart className="w-5 h-5" />
              Donate
            </Link>
            <Link href="/resources" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <Download className="w-5 h-5" />
              Resources
            </Link>
            <Link href="/forum" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <MessageCircle className="w-5 h-5" />
              Forum
            </Link>
            <Link href="/server-ads" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              <Megaphone className="w-5 h-5" />
              Server Ads
            </Link>

            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {session && session.user ? (
              <>
                <Link href="/cart" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors relative">
                  <ShoppingCart className="w-5 h-5" />
                  Cart
                  {cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </Link>
                <Link href="/purchases" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <Package className="w-5 h-5" />
                  Purchases
                </Link>
                {session.user?.role === 'Administrator' && (
                  <Link href="/admin" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                    <User className="w-5 h-5" />
                    Admin
                  </Link>
                )}
                <Link href="/profile" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <User className="w-5 h-5" />
                  Profile
                </Link>
                <button
                  onClick={() => signOut()}
                  className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              </>
            ) : (
              <Link href="/auth/login" className="flex items-center gap-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                <LogIn className="w-5 h-5" />
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 space-y-4">
            <Link href="/marketplace" className="block flex items-center gap-2 py-2">
              <Store className="w-5 h-5" />
              Marketplace
            </Link>
            <Link href="/donate" className="block flex items-center gap-2 py-2">
              <Heart className="w-5 h-5" />
              Donate
            </Link>
            <Link href="/resources" className="block flex items-center gap-2 py-2">
              <Download className="w-5 h-5" />
              Resources
            </Link>
            <Link href="/forum" className="block flex items-center gap-2 py-2">
              <MessageCircle className="w-5 h-5" />
              Forum
            </Link>
            <Link href="/server-ads" className="block flex items-center gap-2 py-2">
              <Megaphone className="w-5 h-5" />
              Server Ads
            </Link>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="flex items-center gap-2 py-2 w-full text-left"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            </button>
            {session && session.user ? (
              <>
                <Link href="/cart" className="block flex items-center gap-2 py-2 relative">
                  <ShoppingCart className="w-5 h-5" />
                  Cart
                  {cartCount > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center ml-auto">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </Link>
                <Link href="/purchases" className="block flex items-center gap-2 py-2">
                  <Package className="w-5 h-5" />
                  Purchases
                </Link>
                <Link href="/profile" className="block flex items-center gap-2 py-2">
                  <User className="w-5 h-5" />
                  Profile
                </Link>
                <button
                  onClick={() => signOut()}
                  className="flex items-center gap-2 py-2 w-full text-left"
                >
                  <LogOut className="w-5 h-5" />
                  Logout
                </button>
              </>
            ) : (
              <Link href="/auth/login" className="block flex items-center gap-2 py-2">
                <LogIn className="w-5 h-5" />
                Login
              </Link>
            )}
          </div>
        )}
      </div>
    </nav>
  )
}

