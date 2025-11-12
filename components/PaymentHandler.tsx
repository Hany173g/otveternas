'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { CheckCircle, XCircle, Loader } from 'lucide-react'
import toast from 'react-hot-toast'

interface PaymentHandlerProps {
  offerId: string
}

export default function PaymentHandler({ offerId }: PaymentHandlerProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [status, setStatus] = useState<'processing' | 'success' | 'error' | null>(null)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)

  useEffect(() => {
    const paymentStatus = searchParams.get('payment')
    const token = searchParams.get('token')

    if (paymentStatus === 'success' && token) {
      handlePaymentSuccess(token)
    } else if (paymentStatus === 'cancelled') {
      setStatus('error')
      toast.error('Payment was cancelled')
    }
  }, [searchParams])

  const handlePaymentSuccess = async (orderId: string) => {
    setStatus('processing')
    
    try {
      const response = await fetch('/api/marketplace/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderId,
          offerId
        }),
      })

      const result = await response.json()

      if (response.ok) {
        setStatus('success')
        setDownloadUrl(result.downloadUrl)
        toast.success('Payment successful! You can now download the item.')
        
        // Clear URL parameters after 3 seconds
        setTimeout(() => {
          router.replace(`/marketplace/${offerId}`)
        }, 3000)
      } else {
        setStatus('error')
        toast.error(result.error || 'Payment verification failed')
      }
    } catch (error) {
      setStatus('error')
      toast.error('Network error occurred')
    }
  }

  if (!status) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6">
        {status === 'processing' && (
          <div className="text-center">
            <Loader className="w-12 h-12 text-blue-600 mx-auto mb-4 animate-spin" />
            <h3 className="text-xl font-semibold mb-2">Processing Payment</h3>
            <p className="text-gray-600 dark:text-gray-400">
              Please wait while we verify your payment...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2 text-green-600">Payment Successful!</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Your purchase has been completed successfully.
            </p>
            
            {downloadUrl && (
              <div className="space-y-3">
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
                >
                  Download Now
                </a>
                <p className="text-xs text-gray-500">
                  You can also access this download from your purchases page.
                </p>
              </div>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="text-center">
            <XCircle className="w-12 h-12 text-red-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2 text-red-600">Payment Failed</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              There was an issue processing your payment. Please try again.
            </p>
            
            <button
              onClick={() => setStatus(null)}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
