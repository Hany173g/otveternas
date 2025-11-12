'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { Heart, Check, Target, User, Server } from 'lucide-react'
import toast from 'react-hot-toast'
import PayPalDonateButton from './PayPalDonateButton'

interface DonationObjective {
  id: string
  title: string
  description: string
  targetAmount: number
  currentAmount: number
  developer: string
  system: string
  status: string
  createdAt: Date | string
  updatedAt: Date | string
}

interface DonateClientProps {
  objectives: DonationObjective[]
}

const donationTiers = [
  {
    tier: 'bronze' as const,
    name: 'Bronze',
    color: 'bronze',
    minAmount: 5,
    benefits: [
      'Access to Bronze-tier resources',
      'Community badge',
      'Priority support',
    ],
  },
  {
    tier: 'silver' as const,
    name: 'Silver',
    color: 'silver',
    minAmount: 25,
    benefits: [
      'All Bronze benefits',
      'Access to Silver-tier resources',
      'Silver community badge',
      'Enhanced priority support',
      'Early access to new features',
    ],
  },
  {
    tier: 'gold' as const,
    name: 'Gold',
    color: 'gold',
    minAmount: 50,
    benefits: [
      'All Silver benefits',
      'Access to Gold-tier resources',
      'Gold community badge',
      'Highest priority support',
      'Exclusive Gold-only content',
      'Direct developer communication',
    ],
  },
]

export default function DonateClient({ objectives: initialObjectives }: DonateClientProps) {
  const { data: sessionData } = useSession()
  const [selectedTier, setSelectedTier] = useState<'bronze' | 'silver' | 'gold' | null>(null)
  const [selectedObjective, setSelectedObjective] = useState<string | null>(null)
  const [customAmount, setCustomAmount] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [objectives, setObjectives] = useState(initialObjectives)

  // Refresh objectives periodically
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/donations/objectives')
        if (response.ok) {
          const data = await response.json()
          setObjectives(data.objectives.filter((obj: any) => obj.status === 'ACTIVE'))
        }
      } catch (error) {
        // Silently fail - don't interrupt user experience
      }
    }, 30000) // Refresh every 30 seconds

    return () => clearInterval(interval)
  }, [])

  const handleDonate = async () => {
    if (!sessionData) {
      toast.error('Please login to donate')
      return
    }

    if (!selectedTier) {
      toast.error('Please select a donation tier')
      return
    }

    const tierConfig = donationTiers.find((t) => t.tier === selectedTier)

    if (!tierConfig) {
      toast.error('Invalid donation tier selected')
      return
    }

    const minAmount = tierConfig.minAmount
    const parsedAmount = customAmount ? Number.parseFloat(customAmount) : minAmount
    const amount = Number.isNaN(parsedAmount) ? 0 : parsedAmount

    if (amount < minAmount) {
      toast.error(`Minimum amount for ${tierConfig.name} tier is $${minAmount}`)
      return
    }

    if (amount <= 0) {
      toast.error('Donation amount must be greater than zero')
      return
    }

    setIsProcessing(true)
    try {
      const response = await fetch('/api/donations/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          tier: tierConfig.tier.toUpperCase(),
          objectiveId: selectedObjective || undefined,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        if (response.status === 401) {
          toast.error('Please login again to donate')
        } else {
          toast.error(result.error || 'Failed to process donation')
        }
        return
      }

      toast.success('Thank you for your donation!')
      setSelectedTier(null)
      setSelectedObjective(null)
      setCustomAmount('')
      
      // Refresh page to show updated totals
      window.location.reload()
    } catch (error) {
      toast.error('An error occurred')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-12">
      {/* Donation Tiers */}
      <section>
        <h2 className="text-3xl font-bold mb-6 text-center">Donation Tiers</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {donationTiers.map((tier) => (
            <div
              key={tier.tier}
              className={`relative p-6 rounded-lg border-2 transition-all ${
                selectedTier === tier.tier
                  ? `border-${tier.color} bg-${tier.color}/10 dark:bg-${tier.color}/20`
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="text-center mb-4">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full bg-${tier.color} text-white text-2xl font-bold mb-2`}>
                  {tier.tier === 'bronze' ? '🥉' : tier.tier === 'silver' ? '🥈' : '🥇'}
                </div>
                <h3 className="text-2xl font-bold mb-2">{tier.name} Tier</h3>
                <p className={`text-${tier.color} font-semibold text-lg`}>
                  ${tier.minAmount}+
                </p>
              </div>

              <ul className="space-y-2 mb-6">
                {tier.benefits.map((benefit, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <Check className={`w-5 h-5 text-${tier.color} flex-shrink-0 mt-0.5`} />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => setSelectedTier(tier.tier)}
                className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${
                  selectedTier === tier.tier
                    ? `bg-${tier.color} text-white`
                    : `bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600`
                }`}
              >
                {selectedTier === tier.tier ? 'Selected' : 'Select Tier'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Objectives */}
      {objectives.length > 0 && (
        <section>
          <h2 className="text-3xl font-bold mb-6 text-center">Donation Objectives</h2>
          <div className="space-y-6">
            {objectives.map((objective) => {
              const progress = (objective.currentAmount / objective.targetAmount) * 100
              return (
                <div
                  key={objective.id}
                  className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-2 border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold mb-2">{objective.title}</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-4">{objective.description}</p>
                    </div>
                    <button
                      onClick={() => setSelectedObjective(objective.id)}
                      className={`ml-4 px-4 py-2 rounded-lg font-semibold transition-colors ${
                        selectedObjective === objective.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      {selectedObjective === objective.id ? 'Selected' : 'Select'}
                    </button>
                  </div>

                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold">Progress</span>
                      <span className="text-sm font-semibold">
                        ${objective.currentAmount.toLocaleString('en-US')} / ${objective.targetAmount.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4">
                      <div
                        className="bg-blue-600 h-4 rounded-full transition-all duration-300"
                        style={{ width: `${Math.min(progress, 100)}%` }}
                      />
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                      {progress.toFixed(1)}% complete
                    </p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-2">
                      <User className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Developer</p>
                        <p className="font-semibold">{objective.developer}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Server className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">System</p>
                        <p className="font-semibold">{objective.system}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Donation Form */}
      {selectedTier && (
        <section className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 border-2 border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold mb-4">Complete Your Donation</h2>
          
          {!sessionData && (
            <div className="mb-4 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-yellow-800 dark:text-yellow-200">
                Please <Link href="/auth/login" className="underline font-semibold">login</Link> or{' '}
                <Link href="/auth/register" className="underline font-semibold">register</Link> to donate
              </p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label htmlFor="amount" className="block text-sm font-medium mb-2">
                Donation Amount (USD)
              </label>
              <input
                type="number"
                id="amount"
                min={donationTiers.find((t) => t.tier === selectedTier)?.minAmount || 0}
                step="0.01"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder={`Minimum: $${donationTiers.find((t) => t.tier === selectedTier)?.minAmount}`}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {selectedObjective && (
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  <Target className="w-4 h-4 inline mr-1" />
                  Your donation will contribute to: <strong>{objectives.find((o) => o.id === selectedObjective)?.title}</strong>
                </p>
              </div>
            )}

            {sessionData ? (
              (() => {
                const tierConfig = donationTiers.find((t) => t.tier === selectedTier)
                if (!tierConfig) return null
                
                const amount = Number.parseFloat(customAmount) || tierConfig.minAmount
                
                return (
                  <div className="space-y-4">
                    <PayPalDonateButton
                      amount={amount}
                      tier={tierConfig.tier.toUpperCase() as 'BRONZE' | 'SILVER' | 'GOLD'}
                      objectiveId={selectedObjective || undefined}
                      onSuccess={() => {
                        setSelectedTier(null)
                        setSelectedObjective(null)
                        setCustomAmount('')
                        window.location.reload()
                      }}
                    />
                    <p className="text-xs text-center text-gray-500 dark:text-gray-400">
                      Secure payment via PayPal
                    </p>
                  </div>
                )
              })()
            ) : (
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg text-center">
                <p className="text-yellow-800 dark:text-yellow-200">
                  Please <Link href="/auth/login" className="underline font-semibold">login</Link> to donate
                </p>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}

