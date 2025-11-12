import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

export function useCartCount() {
  const { data: session } = useSession()
  const [cartCount, setCartCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (session?.user) {
      fetchCartCount()
    } else {
      setCartCount(0)
      setIsLoading(false)
    }
  }, [session])

  const fetchCartCount = async () => {
    try {
      const response = await fetch('/api/cart')
      const data = await response.json()
      
      if (response.ok) {
        setCartCount(data.items.length)
      }
    } catch (error) {
      console.error('Failed to fetch cart count:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const refreshCartCount = () => {
    if (session?.user) {
      fetchCartCount()
    }
  }

  return { cartCount, isLoading, refreshCartCount }
}
