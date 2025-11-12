'use client'

import { useState, useEffect } from 'react'
import { Users, Store, Megaphone, DollarSign, FileText, BarChart3, Trash2, Calendar, Target, Plus, Edit3, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

interface Statistics {
  totalUsers: number
  totalOffers: number
  totalServerAds: number
  totalDonations: number
  totalResources: number
  usersByRole: Record<string, number>
  offersByStatus: Record<string, number>
  adsByStatus: Record<string, number>
  donationsByTier: Record<string, number>
}

interface User {
  id: string
  name: string
  email: string
  role: string
  donationTier: string
}

interface Post {
  id: string
  type: 'offer' | 'serverAd'
  title: string
  userName: string
  status: string
  createdAt: Date | string
  scheduledAt?: Date | string
  expiresAt?: Date | string
}

interface DonationObjectiveItem {
  id: string
  title: string
  description: string
  developer: string
  system: string
  targetAmount: number
  currentAmount: number
  status: string
  createdAt: Date | string
  updatedAt: Date | string
}

const formatEnumLabel = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

export default function AdminDashboardClient() {
  const [activeTab, setActiveTab] = useState<'stats' | 'users' | 'posts' | 'objectives'>('stats')
  const [stats, setStats] = useState<Statistics | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [posts, setPosts] = useState<Post[]>([])
  const [objectives, setObjectives] = useState<DonationObjectiveItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingPost, setEditingPost] = useState<Post | null>(null)
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false)
  const [scheduleData, setScheduleData] = useState({
    scheduledAt: '',
    expiresAt: '',
  })
  const [objectiveForm, setObjectiveForm] = useState({
    title: '',
    description: '',
    developer: '',
    system: '',
    targetAmount: '',
  })
  const [editingObjectiveId, setEditingObjectiveId] = useState<string | null>(null)
  const [editingObjectiveData, setEditingObjectiveData] = useState({
    title: '',
    description: '',
    developer: '',
    system: '',
    targetAmount: '',
    currentAmount: '',
    status: 'ACTIVE',
  })

  useEffect(() => {
    loadData()
  }, [activeTab])

  const loadData = async () => {
    setIsLoading(true)
    try {
      if (activeTab === 'stats') {
        const response = await fetch('/api/admin/stats')
        const result = await response.json()
        if (response.ok) {
          setStats(result.stats)
        }
      } else if (activeTab === 'users') {
        const response = await fetch('/api/admin/users')
        const result = await response.json()
        if (response.ok) {
          setUsers(result.users)
        }
      } else if (activeTab === 'posts') {
        const response = await fetch('/api/admin/posts')
        const result = await response.json()
        if (response.ok) {
          const allPosts: Post[] = [
            ...result.offers.map((offer: any) => ({
              id: offer.id,
              type: 'offer' as const,
              title: offer.title,
              userName: offer.userName,
              status: offer.status,
              createdAt: offer.createdAt,
              scheduledAt: (offer as any).scheduledAt,
              expiresAt: (offer as any).expiresAt,
            })),
            ...result.serverAds.map((ad: any) => ({
              id: ad.id,
              type: 'serverAd' as const,
              title: ad.title,
              userName: ad.userName,
              status: ad.status,
              createdAt: ad.createdAt,
              scheduledAt: ad.scheduledAt,
              expiresAt: ad.expiresAt,
            })),
          ]
          setPosts(allPosts)
        }
      } else if (activeTab === 'objectives') {
        const response = await fetch('/api/admin/donations/objectives')
        const result = await response.json()
        if (response.ok) {
          setObjectives(result.objectives)
        }
      }
    } catch (error) {
      toast.error('Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateUserRole = async (userId: string, role: string) => {
    try {
      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role }),
      })

      if (response.ok) {
        toast.success('User role updated')
        loadData()
      } else {
        const result = await response.json()
        toast.error(result.error || 'Failed to update user')
      }
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      const response = await fetch(`/api/admin/users?userId=${userId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('User deleted')
        loadData()
      } else {
        const result = await response.json()
        toast.error(result.error || 'Failed to delete user')
      }
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const handleUpdatePostStatus = async (post: Post, status: string) => {
    try {
      const response = await fetch('/api/admin/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: post.type, id: post.id, status }),
      })

      if (response.ok) {
        toast.success('Post status updated')
        loadData()
      } else {
        const result = await response.json()
        toast.error(result.error || 'Failed to update post')
      }
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const handleDeletePost = async (post: Post) => {
    if (!confirm('Are you sure you want to delete this post?')) return

    try {
      const response = await fetch(`/api/admin/posts?type=${post.type}&id=${post.id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        toast.success('Post deleted')
        loadData()
      } else {
        const result = await response.json()
        toast.error(result.error || 'Failed to delete post')
      }
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const handleSchedulePost = async () => {
    if (!editingPost) return

    try {
      const response = await fetch('/api/admin/posts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: editingPost.type,
          id: editingPost.id,
          scheduledAt: scheduleData.scheduledAt || undefined,
          expiresAt: scheduleData.expiresAt || undefined,
        }),
      })

      if (response.ok) {
        toast.success('Post schedule updated')
        setScheduleModalOpen(false)
        setEditingPost(null)
        setScheduleData({ scheduledAt: '', expiresAt: '' })
        loadData()
      } else {
        const result = await response.json()
        toast.error(result.error || 'Failed to update schedule')
      }
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const openScheduleModal = (post: Post) => {
    setEditingPost(post)
    setScheduleData({
      scheduledAt: post.scheduledAt ? format(new Date(post.scheduledAt), "yyyy-MM-dd'T'HH:mm") : '',
      expiresAt: post.expiresAt ? format(new Date(post.expiresAt), "yyyy-MM-dd'T'HH:mm") : '',
    })
    setScheduleModalOpen(true)
  }

  const resetObjectiveForm = () => {
    setObjectiveForm({
      title: '',
      description: '',
      developer: '',
      system: '',
      targetAmount: '',
    })
  }

  const handleCreateObjective = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const targetAmount = Number.parseInt(objectiveForm.targetAmount, 10)
    if (Number.isNaN(targetAmount) || targetAmount <= 0) {
      toast.error('Target amount must be greater than zero')
      return
    }

    try {
      const response = await fetch('/api/admin/donations/objectives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: objectiveForm.title,
          description: objectiveForm.description,
          developer: objectiveForm.developer,
          system: objectiveForm.system,
          targetAmount,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to create objective')
        return
      }

      toast.success('Objective created')
      resetObjectiveForm()
      loadData()
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const startEditObjective = (objective: DonationObjectiveItem) => {
    setEditingObjectiveId(objective.id)
    setEditingObjectiveData({
      title: objective.title,
      description: objective.description,
      developer: objective.developer,
      system: objective.system,
      targetAmount: objective.targetAmount.toString(),
      currentAmount: objective.currentAmount.toString(),
      status: objective.status,
    })
  }

  const cancelObjectiveEdit = () => {
    setEditingObjectiveId(null)
    setEditingObjectiveData({
      title: '',
      description: '',
      developer: '',
      system: '',
      targetAmount: '',
      currentAmount: '',
      status: 'ACTIVE',
    })
  }

  const handleUpdateObjective = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingObjectiveId) return

    const body: Record<string, unknown> = {}

    if (editingObjectiveData.title.trim()) body.title = editingObjectiveData.title
    if (editingObjectiveData.description.trim()) body.description = editingObjectiveData.description
    if (editingObjectiveData.developer.trim()) body.developer = editingObjectiveData.developer
    if (editingObjectiveData.system.trim()) body.system = editingObjectiveData.system

    const targetAmount = Number.parseInt(editingObjectiveData.targetAmount, 10)
    if (!Number.isNaN(targetAmount)) {
      body.targetAmount = targetAmount
    }

    const currentAmount = Number.parseInt(editingObjectiveData.currentAmount, 10)
    if (!Number.isNaN(currentAmount)) {
      body.currentAmount = currentAmount
    }

    body.status = editingObjectiveData.status

    try {
      const response = await fetch('/api/admin/donations/objectives', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingObjectiveId, ...body }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to update objective')
        return
      }

      toast.success('Objective updated')
      cancelObjectiveEdit()
      loadData()
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  const handleDeleteObjective = async (id: string) => {
    if (!confirm('Are you sure you want to delete this objective?')) return

    try {
      const response = await fetch(`/api/admin/donations/objectives?id=${id}`, {
        method: 'DELETE',
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || 'Failed to delete objective')
        return
      }

      toast.success('Objective deleted')
      if (editingObjectiveId === id) {
        cancelObjectiveEdit()
      }
      loadData()
    } catch (error) {
      toast.error('An error occurred')
    }
  }

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'stats'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <BarChart3 className="w-5 h-5 inline mr-2" />
            Statistics
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'users'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Users className="w-5 h-5 inline mr-2" />
            Users
          </button>
          <button
            onClick={() => setActiveTab('posts')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'posts'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <FileText className="w-5 h-5 inline mr-2" />
            Posts
          </button>
          <button
            onClick={() => setActiveTab('objectives')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'objectives'
                ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Target className="w-5 h-5 inline mr-2" />
            Objectives
          </button>
        </nav>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-center py-16">
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      ) : (
        <>
          {/* Statistics Tab */}
          {activeTab === 'stats' && stats && (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Users</p>
                    <p className="text-3xl font-bold mt-2">{stats.totalUsers}</p>
                  </div>
                  <Users className="w-12 h-12 text-blue-600 dark:text-blue-400" />
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Offers</p>
                    <p className="text-3xl font-bold mt-2">{stats.totalOffers}</p>
                  </div>
                  <Store className="w-12 h-12 text-green-600 dark:text-green-400" />
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Server Ads</p>
                    <p className="text-3xl font-bold mt-2">{stats.totalServerAds}</p>
                  </div>
                  <Megaphone className="w-12 h-12 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Total Donations</p>
                    <p className="text-3xl font-bold mt-2">${stats.totalDonations.toLocaleString()}</p>
                  </div>
                  <DollarSign className="w-12 h-12 text-purple-600 dark:text-purple-400" />
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 md:col-span-2">
                <h3 className="text-lg font-bold mb-4">Users by Role</h3>
                <div className="space-y-2">
                {Object.entries(stats.usersByRole).map(([role, count]) => (
                  <div key={role} className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{formatEnumLabel(role)}</span>
                      <span className="font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 md:col-span-2">
                <h3 className="text-lg font-bold mb-4">Offers by Status</h3>
                <div className="space-y-2">
                {Object.entries(stats.offersByStatus).map(([status, count]) => (
                  <div key={status} className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{formatEnumLabel(status)}</span>
                      <span className="font-semibold">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Donation Tier
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{user.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{user.email}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <select
                          value={user.role}
                          onChange={(e) => handleUpdateUserRole(user.id, e.target.value)}
                          className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                        >
                          <option value="ADMINISTRATOR">Administrator</option>
                          <option value="MODERATOR">Moderator</option>
                          <option value="SUPPORT">Support</option>
                          <option value="COMMUNITY_FRIEND">Community Friend</option>
                          <option value="DEVELOPER">Developer</option>
                          <option value="MEMBER">Member</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">{formatEnumLabel(user.donationTier)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleDeleteUser(user.id)}
                          className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Posts Tab */}
          {activeTab === 'posts' && (
            <div className="space-y-4">
              {posts.map((post) => (
                <div key={post.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          post.type === 'offer' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}>
                          {post.type === 'offer' ? 'Offer' : 'Server Ad'}
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          post.status === 'ACTIVE' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                          post.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200' :
                          post.status === 'SOLD' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' :
                          post.status === 'CLOSED' ? 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-gray-200' :
                          post.status === 'REJECTED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                        }`}>
                          {formatEnumLabel(post.status)}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold mb-2">{post.title}</h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">By {post.userName}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-500">
                        Created: {format(new Date(post.createdAt), 'MMM d, yyyy HH:mm')}
                      </p>
                      {post.scheduledAt && (
                        <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                          Scheduled: {format(new Date(post.scheduledAt), 'MMM d, yyyy HH:mm')}
                        </p>
                      )}
                      {post.expiresAt && (
                        <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                          Expires: {format(new Date(post.expiresAt), 'MMM d, yyyy HH:mm')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {(() => {
                        const statusOptions =
                          post.type === 'offer'
                            ? ['ACTIVE', 'PENDING', 'SOLD', 'CLOSED', 'REJECTED', 'EXPIRED']
                            : ['ACTIVE', 'PENDING', 'REJECTED', 'EXPIRED']
                        return (
                          <select
                            value={post.status}
                            onChange={(e) => handleUpdatePostStatus(post, e.target.value)}
                            className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700"
                          >
                            {statusOptions.map((statusValue) => (
                              <option key={statusValue} value={statusValue}>
                                {formatEnumLabel(statusValue)}
                              </option>
                            ))}
                          </select>
                        )
                      })()}
                      <button
                        onClick={() => openScheduleModal(post)}
                        className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                        title="Schedule"
                      >
                        <Calendar className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDeletePost(post)}
                        className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Objectives Tab */}
          {activeTab === 'objectives' && (
            <div className="space-y-6">
              <section className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Launch a new objective
                </h3>
                <form className="grid gap-4" onSubmit={handleCreateObjective}>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Title</label>
                      <input
                        value={objectiveForm.title}
                        onChange={(e) => setObjectiveForm({ ...objectiveForm, title: e.target.value })}
                        required
                        maxLength={120}
                        className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                        placeholder="Fund the Seasonal Forge"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Target Amount (USD)</label>
                      <input
                        type="number"
                        min={1}
                        value={objectiveForm.targetAmount}
                        onChange={(e) => setObjectiveForm({ ...objectiveForm, targetAmount: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">Developer / Team</label>
                      <input
                        value={objectiveForm.developer}
                        onChange={(e) => setObjectiveForm({ ...objectiveForm, developer: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                        placeholder="OTV Core Squad"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold">System / Project</label>
                      <input
                        value={objectiveForm.system}
                        onChange={(e) => setObjectiveForm({ ...objectiveForm, system: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                        placeholder="Dynamic Quest Engine"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold">Objective Pitch</label>
                    <textarea
                      value={objectiveForm.description}
                      onChange={(e) => setObjectiveForm({ ...objectiveForm, description: e.target.value })}
                      required
                      rows={4}
                      className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                      placeholder="Explain how this funding evolves the community's Tibia experience."
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                    >
                      Create Objective
                    </button>
                  </div>
                </form>
              </section>

              <section className="space-y-4">
                {objectives.length === 0 ? (
                  <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                    <p className="text-gray-600 dark:text-gray-400">No objectives launched yet. Start one above.</p>
                  </div>
                ) : (
                  objectives.map((objective) => {
                    const progress = Math.min((objective.currentAmount / objective.targetAmount) * 100, 100)
                    const isEditing = editingObjectiveId === objective.id
                    return (
                      <div key={objective.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 border border-gray-200 dark:border-gray-700">
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200">
                                {formatEnumLabel(objective.status)}
                              </span>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                Raised ${objective.currentAmount.toLocaleString()} / ${objective.targetAmount.toLocaleString()}
                              </p>
                            </div>
                            <h4 className="text-2xl font-semibold mb-1">{objective.title}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                              {objective.description}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {objective.developer} • {objective.system}
                            </p>
                            <div className="mt-4">
                              <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                                <div
                                  className="h-full bg-blue-600 dark:bg-blue-400"
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {progress.toFixed(1)}% funded
                              </p>
                            </div>
                          </div>

                          <div className="flex items-start gap-2">
                            {isEditing ? (
                              <button
                                onClick={cancelObjectiveEdit}
                                className="p-2 rounded text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                                title="Cancel edit"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => startEditObjective(objective)}
                                className="p-2 rounded text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 hover:bg-blue-50 dark:hover:bg-blue-900/30"
                                title="Edit objective"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteObjective(objective.id)}
                              className="p-2 rounded text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200 hover:bg-red-50 dark:hover:bg-red-900/30"
                              title="Delete objective"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {isEditing && (
                          <form className="mt-4 grid gap-4" onSubmit={handleUpdateObjective}>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">Title</label>
                                <input
                                  value={editingObjectiveData.title}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, title: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">Developer</label>
                                <input
                                  value={editingObjectiveData.developer}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, developer: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">System</label>
                                <input
                                  value={editingObjectiveData.system}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, system: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">Status</label>
                                <select
                                  value={editingObjectiveData.status}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, status: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                >
                                  <option value="ACTIVE">Active</option>
                                  <option value="COMPLETED">Completed</option>
                                  <option value="CANCELLED">Cancelled</option>
                                </select>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <label className="text-sm font-semibold">Description</label>
                              <textarea
                                value={editingObjectiveData.description}
                                onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, description: e.target.value })}
                                rows={3}
                                className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                              />
                            </div>
                            <div className="grid md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">Target Amount</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={editingObjectiveData.targetAmount}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, targetAmount: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                              <div className="space-y-2">
                                <label className="text-sm font-semibold">Current Amount</label>
                                <input
                                  type="number"
                                  min={0}
                                  value={editingObjectiveData.currentAmount}
                                  onChange={(e) => setEditingObjectiveData({ ...editingObjectiveData, currentAmount: e.target.value })}
                                  className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-blue-500"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end gap-3">
                              <button
                                type="button"
                                onClick={cancelObjectiveEdit}
                                className="px-4 py-2 rounded border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-2 rounded bg-blue-600 text-white font-semibold hover:bg-blue-700"
                              >
                                Save Changes
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )
                  })
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* Schedule Modal */}
      {scheduleModalOpen && editingPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
            <h2 className="text-2xl font-bold mb-4">Schedule Post</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Schedule Start (Date & Time)
                </label>
                <input
                  type="datetime-local"
                  value={scheduleData.scheduledAt}
                  onChange={(e) => setScheduleData({ ...scheduleData, scheduledAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Expires At (Date & Time)
                </label>
                <input
                  type="datetime-local"
                  value={scheduleData.expiresAt}
                  onChange={(e) => setScheduleData({ ...scheduleData, expiresAt: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => {
                    setScheduleModalOpen(false)
                    setEditingPost(null)
                    setScheduleData({ scheduledAt: '', expiresAt: '' })
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSchedulePost}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

