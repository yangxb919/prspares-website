import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import { getBrowserClient } from '@/lib/supabase/client'
import { getAdminActor } from '@/lib/admin/actor'
import Link from 'next/link'
import { Mail, Calendar, User, Eye, EyeOff, Trash2, RefreshCw, Download } from 'lucide-react'
import { convertToProduct, convertToProducts, convertToPost, convertToPosts, convertToContactSubmissions, convertToNewsletterSubscriptions, convertToPostSEOInfos, safeString, safeNumber } from '@/utils/type-converters';

interface NewsletterSubscription {
  id: number
  email: string
  status: 'active' | 'unsubscribed'
  source?: 'footer' | 'blog' | 'unknown'
  ip_address: string
  user_agent: string
  subscribed_at: string
  resubscribed_at?: string
  unsubscribed_at?: string
  created_at: string
  updated_at: string
}

export default function NewsletterAdmin() {
  const [subscriptions, setSubscriptions] = useState<NewsletterSubscription[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    unsubscribed: 0
  })
  const router = useRouter()

  const supabase = getBrowserClient()

  const verifyAccess = async () => {
    const actor = await getAdminActor()
    if (actor?.role === 'admin') return true
    setSubscriptions([])
    setSelectedIds([])
    router.replace(actor ? '/admin' : '/auth/signin')
    return false
  }

  useEffect(() => {
    fetchSubscriptions()
  }, [])

  const fetchSubscriptions = async () => {
    if (!(await verifyAccess())) return
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('newsletter_subscriptions')
        .select('*')
        .order('created_at', { ascending: false })

      if (fetchError) {
        throw fetchError
      }

      setSubscriptions((data as any) || [])
      
      // Calculate stats
      const total = data?.length || 0
      const active = data?.filter((sub: any) => sub.status === 'active').length || 0
      const unsubscribed = data?.filter((sub: any) => sub.status === 'unsubscribed').length || 0
      
      setStats({ total, active, unsubscribed })
      setSelectedIds([])

    } catch (err: any) {

      setError('Failed to load newsletter subscriptions')
    } finally {
      setLoading(false)
    }
  }

  const handleUnsubscribe = async (id: number, email: string) => {
    if (!(await verifyAccess())) return
    if (!confirm(`Are you sure you want to unsubscribe ${email}?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('newsletter_subscriptions')
        .update({
          status: 'unsubscribed',
          unsubscribed_at: new Date().toISOString()
        })
        .eq('id', String(id))
        .select('id').single()

      if (error) throw error

      await fetchSubscriptions()
      alert('Subscription updated successfully')
    } catch (err: any) {

      alert('Failed to update subscription')
    }
  }

  const handleReactivate = async (id: number, email: string) => {
    if (!(await verifyAccess())) return
    if (!confirm(`Are you sure you want to reactivate ${email}?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('newsletter_subscriptions')
        .update({
          status: 'active',
          resubscribed_at: new Date().toISOString()
        })
        .eq('id', String(id))
        .select('id').single()

      if (error) throw error

      await fetchSubscriptions()
      alert('Subscription reactivated successfully')
    } catch (err: any) {

      alert('Failed to reactivate subscription')
    }
  }

  const handleDeleteOne = async (id: number, email: string) => {
    if (!(await verifyAccess())) return
    if (!confirm(`Are you sure you want to delete subscription record for ${email}? This cannot be undone.`)) {
      return
    }

    try {
      setDeleting(true)
      const { data, error } = await supabase
        .from('newsletter_subscriptions')
        .delete()
        .select('id')
        .eq('id', String(id))

      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('No rows were deleted. Check row-level security (RLS) delete policy.')
      }

      setSelectedIds(prev => prev.filter(itemId => itemId !== id))
      await fetchSubscriptions()
      alert('Subscription deleted successfully')
    } catch (err: any) {

      alert('Failed to delete subscription')
    } finally {
      setDeleting(false)
    }
  }

  const handleDeleteSelected = async () => {
    if (!(await verifyAccess())) return
    if (selectedIds.length === 0) return
    if (!confirm(`Are you sure you want to delete ${selectedIds.length} selected subscription(s)? This cannot be undone.`)) {
      return
    }

    try {
      setDeleting(true)
      const { data, error } = await supabase
        .from('newsletter_subscriptions')
        .delete()
        .select('id')
        .in('id', selectedIds)

      if (error) throw error
      if (!data || data.length === 0) {
        throw new Error('No rows were deleted. Check row-level security (RLS) delete policy.')
      }

      await fetchSubscriptions()
      alert(`Deleted ${data.length} subscription(s) successfully`)
    } catch (err: any) {

      alert('Failed to delete selected subscriptions')
    } finally {
      setDeleting(false)
    }
  }

  const isAllSelected = subscriptions.length > 0 && selectedIds.length === subscriptions.length

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([])
      return
    }
    setSelectedIds(subscriptions.map(item => item.id))
  }

  const toggleSelectOne = (id: number) => {
    setSelectedIds(prev => (
      prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
    ))
  }

  const exportSubscriptions = async () => {
    if (!(await verifyAccess())) return
    const activeSubscriptions = subscriptions.filter(sub => sub.status === 'active')
    const csvContent = [
      'Email,Status,Source,Subscribed Date,IP Address',
      ...activeSubscriptions.map(sub => 
        `${sub.email},${sub.status},${sub.source || 'unknown'},${new Date(sub.subscribed_at).toLocaleDateString()},${sub.ip_address}`
      )
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `newsletter-subscriptions-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatIPAddress = (ip: string) => {
    if (!ip || ip === 'unknown') return 'Unknown';
    if (ip === '::1') return '127.0.0.1 (localhost)';
    if (ip === '127.0.0.1') return '127.0.0.1 (localhost)';
    if (ip.includes('localhost')) return ip;
    if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      return `${ip} (private)`;
    }
    return ip;
  }

  const formatUserAgent = (userAgent: string) => {
    if (!userAgent || userAgent === 'unknown') return 'Unknown';

    // Extract browser name and version
    if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
      const match = userAgent.match(/Chrome\/([0-9.]+)/);
      return `Chrome ${match ? match[1].split('.')[0] : ''}`;
    } else if (userAgent.includes('Firefox')) {
      const match = userAgent.match(/Firefox\/([0-9.]+)/);
      return `Firefox ${match ? match[1].split('.')[0] : ''}`;
    } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
      const match = userAgent.match(/Version\/([0-9.]+)/);
      return `Safari ${match ? match[1].split('.')[0] : ''}`;
    } else if (userAgent.includes('Edg')) {
      const match = userAgent.match(/Edg\/([0-9.]+)/);
      return `Edge ${match ? match[1].split('.')[0] : ''}`;
    }

    return 'Other Browser';
  }

  const formatSource = (source?: string) => {
    if (!source || source === 'unknown') return 'Unknown';
    if (source === 'footer') return 'Footer';
    if (source === 'blog') return 'Blog';
    return source;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4" size={32} />
          <p>Loading newsletter subscriptions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Newsletter Subscriptions</h1>
              <p className="text-gray-900">Manage newsletter subscribers</p>
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handleDeleteSelected}
                disabled={selectedIds.length === 0 || deleting}
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Trash2 size={16} />
                <span>{deleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}</span>
              </button>
              <button
                onClick={exportSubscriptions}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md flex items-center space-x-2"
              >
                <Download size={16} />
                <span>Export CSV</span>
              </button>
              <button
                onClick={fetchSubscriptions}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center space-x-2"
              >
                <RefreshCw size={16} />
                <span>Refresh</span>
              </button>
              <Link
                href="/admin"
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-md"
              >
                Back to Admin
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Mail className="text-blue-500" size={24} />
              <div className="ml-4">
                <p className="text-sm text-gray-900">Total Subscriptions</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <Eye className="text-green-500" size={24} />
              <div className="ml-4">
                <p className="text-sm text-gray-900">Active Subscribers</p>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <div className="flex items-center">
              <EyeOff className="text-red-500" size={24} />
              <div className="ml-4">
                <p className="text-sm text-gray-900">Unsubscribed</p>
                <p className="text-2xl font-bold text-red-600">{stats.unsubscribed}</p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {/* Subscriptions Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                      aria-label="Select all subscriptions"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Subscribed Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Source
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    IP Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Browser
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-800 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {subscriptions.map((subscription) => (
                  <tr key={subscription.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(subscription.id)}
                        onChange={() => toggleSelectOne(subscription.id)}
                        className="w-4 h-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                        aria-label={`Select ${subscription.email}`}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Mail size={16} className="text-gray-900 mr-2" />
                        <span className="text-sm font-medium text-gray-900">
                          {subscription.email}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        subscription.status === 'active' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {subscription.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDate(subscription.subscribed_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                      {formatSource(subscription.source)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                      {formatIPAddress(subscription.ip_address)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                      <span title={subscription.user_agent}>
                        {formatUserAgent(subscription.user_agent)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {subscription.status === 'active' ? (
                        <button
                          onClick={() => handleUnsubscribe(subscription.id, subscription.email)}
                          className="text-red-600 hover:text-red-900 mr-3"
                        >
                          Unsubscribe
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(subscription.id, subscription.email)}
                          className="text-green-600 hover:text-green-900 mr-3"
                        >
                          Reactivate
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteOne(subscription.id, subscription.email)}
                        disabled={deleting}
                        className="text-red-700 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {subscriptions.length === 0 && (
            <div className="text-center py-12">
              <Mail size={48} className="mx-auto text-gray-900 mb-4" />
              <p className="text-gray-800">No newsletter subscriptions found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
