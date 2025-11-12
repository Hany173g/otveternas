'use client'

import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'

interface PayPalDonateButtonProps {
  amount: number
  tier: 'BRONZE' | 'SILVER' | 'GOLD'
  objectiveId?: string
  onSuccess?: () => void
}

export default function PayPalDonateButton({
  amount,
  tier,
  objectiveId,
  onSuccess,
}: PayPalDonateButtonProps) {
  const { data: session } = useSession()
  const router = useRouter()

  const paypalClientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || ''

  if (!paypalClientId) {
    return (
      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <p className="text-yellow-800 dark:text-yellow-200 text-sm">
          PayPal is not configured. Please contact support.
        </p>
      </div>
    )
  }

  const createOrder = async () => {
    try {
      const response = await fetch('/api/donations/paypal/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          tier,
          objectiveId,
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Failed to create order')
      }

      return data.orderId
    } catch (error) {
      console.error('Error creating PayPal order:', error)
      toast.error('Failed to initialize payment')
      throw error
    }
  }

  const onApprove = async (data: { orderID: string }) => {
    try {
      const response = await fetch('/api/donations/paypal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: data.orderID,
          amount,
          tier,
          objectiveId,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Payment processing failed')
        return
      }

      toast.success('Thank you for your donation!')
      if (onSuccess) {
        onSuccess()
      } else {
        router.refresh()
        setTimeout(() => {
          window.location.reload()
        }, 1000)
      }
    } catch (error) {
      console.error('Error processing payment:', error)
      toast.error('An error occurred while processing your payment')
    }
  }

  const onError = (err: any) => {
    console.error('PayPal error:', err)
    toast.error('Payment was cancelled or failed')
  }

  return (
    <PayPalScriptProvider
      options={{
        clientId: paypalClientId,
        currency: 'USD',
        intent: 'capture',
      }}
    >
      <PayPalButtons
        createOrder={createOrder}
        onApprove={onApprove}
        onError={onError}
        style={{
          layout: 'vertical',
          color: 'blue',
          shape: 'rect',
          label: 'paypal',
        }}
      />
    </PayPalScriptProvider>
  )
}

