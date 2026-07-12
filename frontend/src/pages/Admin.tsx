import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'
const ORDER_POLLING_INTERVAL_MS = 10000

type AdminTab = 'products' | 'users' | 'orders' | 'analytics'
type PreviewMode = 'admin' | 'user'

interface Product {
  _id: string
  productId: string
  name: string
  description: string
  shortDescription?: string
  price: number
  originalPrice?: number | null
  category: string
  stock: number
  mainImage: string
  isFeatured: boolean
  isActive: boolean
}

interface User {
  _id: string
  username: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

interface OrderItem {
  productId: string
  name: string
  quantity: number
}

interface OrderRecord {
  _id: string
  approvalStatus?: 'pending' | 'approved' | 'rejected'
  paymentStatus?: 'not_allowed' | 'pending' | 'completed'
  handSize: string
  region: string
  country: string
  color: string
  subtotal: number
  totalItems: number
  adminNote: string
  paymentMethod?: string
  createdAt: string
  user?: {
    _id: string
    username: string
    email: string
    firstName?: string
    lastName?: string
  }
  items: OrderItem[]
}

interface OrderSummary {
  pendingCount: number
  approvedCount: number
  rejectedCount: number
  paidCount: number
}

interface AnalyticsRow {
  date: string
  total_products: number
  active_products: number
  featured_products: number
  stock_alerts: number
  total_users: number
  active_users: number
  pending_orders: number
  approved_orders: number
  rejected_orders: number
  paid_orders: number
}

interface ProductForm {
  productId: string
  name: string
  description: string
  shortDescription: string
  price: number
  originalPrice: number
  category: string
  stock: number
  isFeatured: boolean
  isActive: boolean
  image: File | null
}

const emptyForm: ProductForm = {
  productId: '',
  name: '',
  description: '',
  shortDescription: '',
  price: 0,
  originalPrice: 0,
  category: '',
  stock: 0,
  isFeatured: false,
  isActive: true,
  image: null
}

const authHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const imageUrl = (value: string) => {
  if (!value) return '/placeholder-product.svg'
  if (value.startsWith('http://') || value.startsWith('https://') || value.startsWith('data:')) return value
  return `${API_BASE_URL}${value.startsWith('/') ? value : `/${value}`}`
}

const toMoney = (value: number) => `$${value.toLocaleString()}`

const emptyAnalyticsRow: AnalyticsRow = {
  date: '',
  total_products: 0,
  active_products: 0,
  featured_products: 0,
  stock_alerts: 0,
  total_users: 0,
  active_users: 0,
  pending_orders: 0,
  approved_orders: 0,
  rejected_orders: 0,
  paid_orders: 0
}

const parseAnalyticsCsv = (csv: string): AnalyticsRow[] => {
  const lines = csv.trim().split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) return []

  return lines.slice(1).map((line) => {
    const values = line.split(',')
    return {
      date: values[0] || '',
      total_products: Number(values[1] || 0),
      active_products: Number(values[2] || 0),
      featured_products: Number(values[3] || 0),
      stock_alerts: Number(values[4] || 0),
      total_users: Number(values[5] || 0),
      active_users: Number(values[6] || 0),
      pending_orders: Number(values[7] || 0),
      approved_orders: Number(values[8] || 0),
      rejected_orders: Number(values[9] || 0),
      paid_orders: Number(values[10] || 0)
    }
  })
}

const formatAnalyticsDate = (date: string, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => {
  if (!date) return '—'
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', options)
}

const percentageChange = (start: number, end: number) => {
  if (start === 0) return end > 0 ? 100 : 0
  return Math.round(((end - start) / start) * 100)
}

const escapeHtml = (value: string | number) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#039;'
}[character] || character))

const TrendChart: React.FC<{ data: AnalyticsRow[] }> = ({ data }) => {
  const width = 720
  const height = 250
  const padding = { top: 22, right: 22, bottom: 42, left: 34 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const maxValue = Math.max(...data.flatMap((row) => [row.total_products, row.total_users]), 1)
  const x = (index: number) => padding.left + (data.length <= 1 ? chartWidth / 2 : (index / (data.length - 1)) * chartWidth)
  const y = (value: number) => padding.top + chartHeight - (value / maxValue) * chartHeight
  const linePoints = (key: 'total_products' | 'total_users') => data.map((row, index) => `${x(index)},${y(row[key])}`).join(' ')

  return (
    <div className="analytics-chart-wrap">
      <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Thirty day products and users growth trend">
        <defs>
          <linearGradient id="trendArea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#7c5cff" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((step) => {
          const value = Math.round((maxValue / 4) * step)
          const lineY = y(value)
          return <g key={step}><line x1={padding.left} x2={width - padding.right} y1={lineY} y2={lineY} className="chart-grid-line" /><text x={padding.left - 10} y={lineY + 4} textAnchor="end" className="chart-axis-label">{value}</text></g>
        })}
        {data.length > 1 && <polygon points={`${linePoints('total_products')} ${x(data.length - 1)},${padding.top + chartHeight} ${x(0)},${padding.top + chartHeight}`} fill="url(#trendArea)" />}
        <polyline points={linePoints('total_products')} className="trend-line trend-line-products" />
        <polyline points={linePoints('total_users')} className="trend-line trend-line-users" />
        {data.map((row, index) => <g key={row.date}><circle cx={x(index)} cy={y(row.total_products)} r="3.5" className="trend-dot trend-dot-products"><title>{`${formatAnalyticsDate(row.date)}: ${row.total_products} products`}</title></circle><circle cx={x(index)} cy={y(row.total_users)} r="3.5" className="trend-dot trend-dot-users"><title>{`${formatAnalyticsDate(row.date)}: ${row.total_users} users`}</title></circle>{(index % 5 === 0 || index === data.length - 1) && <text x={x(index)} y={height - 13} textAnchor="middle" className="chart-axis-label">{formatAnalyticsDate(row.date)}</text>}</g>)}
      </svg>
      <div className="chart-legend"><span><i className="legend-dot products-dot"></i> Products</span><span><i className="legend-dot users-dot"></i> Users</span><span className="chart-caption">Daily snapshot</span></div>
    </div>
  )
}

const PortfolioMixChart: React.FC<{ total: number; featured: number }> = ({ total, featured }) => {
  const radius = 43
  const circumference = 2 * Math.PI * radius
  const safeFeatured = Math.min(Math.max(featured, 0), total)
  const featuredLength = total > 0 ? (safeFeatured / total) * circumference : 0
  const standard = Math.max(total - safeFeatured, 0)

  return (
    <div className="mix-chart-wrap">
      <div className="donut-chart">
        <svg viewBox="0 0 120 120" role="img" aria-label="Featured and standard product mix">
          <circle cx="60" cy="60" r={radius} className="donut-track" />
          <circle cx="60" cy="60" r={radius} className="donut-value" strokeDasharray={`${featuredLength} ${circumference - featuredLength}`} transform="rotate(-90 60 60)" />
        </svg>
        <div className="donut-center"><strong>{total}</strong><span>products</span></div>
      </div>
      <div className="mix-legend"><div><span className="mix-swatch featured-swatch"></span><span>Featured</span><strong>{safeFeatured}</strong></div><div><span className="mix-swatch standard-swatch"></span><span>Standard</span><strong>{standard}</strong></div></div>
    </div>
  )
}

const OperationsBarChart: React.FC<{ row: AnalyticsRow }> = ({ row }) => {
  const values = [
    { label: 'Products', value: row.total_products, className: 'bar-products' },
    { label: 'Users', value: row.total_users, className: 'bar-users' },
    { label: 'Pending', value: row.pending_orders, className: 'bar-pending' },
    { label: 'Approved', value: row.approved_orders, className: 'bar-approved' },
    { label: 'Paid', value: row.paid_orders, className: 'bar-paid' }
  ]
  const maxValue = Math.max(...values.map((item) => item.value), 1)

  return (
    <div className="operations-chart">
      <div className="chart-bars" role="img" aria-label="Latest operations snapshot bar chart">
        {values.map((item) => <div className="chart-bar-item" key={item.label}><div className="chart-bar-value">{item.value}</div><div className="chart-bar-track"><div className={`chart-bar-fill ${item.className}`} style={{ height: `${item.value > 0 ? Math.max((item.value / maxValue) * 100, 8) : 3}%` }}></div></div><span>{item.label}</span></div>)}
      </div>
      <p className="chart-caption">Latest snapshot · {formatAnalyticsDate(row.date, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
    </div>
  )
}

const normalizeApprovalStatus = (status?: string): 'pending' | 'approved' | 'rejected' => {
  if (status === 'approved' || status === 'rejected') return status
  return 'pending'
}

const normalizePaymentStatus = (
  status: string | undefined,
  approvalStatus: 'pending' | 'approved' | 'rejected'
): 'not_allowed' | 'pending' | 'completed' => {
  if (status === 'completed') return 'completed'
  if (approvalStatus === 'approved') return 'pending'
  return 'not_allowed'
}

const normalizeOrderRecord = (order: any): OrderRecord => {
  const approvalStatus = normalizeApprovalStatus(order?.approvalStatus)
  const paymentStatus = normalizePaymentStatus(order?.paymentStatus, approvalStatus)

  return {
    ...order,
    approvalStatus,
    paymentStatus,
    adminNote: typeof order?.adminNote === 'string' ? order.adminNote : '',
    items: Array.isArray(order?.items) ? order.items : []
  }
}

const normalizeOrderRecords = (input: any): OrderRecord[] => {
  if (!Array.isArray(input)) return []
  return input.map(normalizeOrderRecord)
}

const Admin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('products')
  const [previewMode, setPreviewMode] = useState<PreviewMode>('admin')
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [orders, setOrders] = useState<OrderRecord[]>([])
  const [analyticsData, setAnalyticsData] = useState<AnalyticsRow[]>([])
  const [analyticsDataLoading, setAnalyticsDataLoading] = useState(false)
  const [showAnalyticsSummary, setShowAnalyticsSummary] = useState(true)
  const [orderSummary, setOrderSummary] = useState<OrderSummary>({
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    paidCount: 0
  })
  const [pendingOrderNotifications, setPendingOrderNotifications] = useState(0)
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null)

  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [addPreview, setAddPreview] = useState('')
  const [editImage, setEditImage] = useState<File | null>(null)
  const [editPreview, setEditPreview] = useState('')
  const [saving, setSaving] = useState(false)
  const [orderActionId, setOrderActionId] = useState<string | null>(null)
  const [orderActionType, setOrderActionType] = useState<'approve' | 'reject' | null>(null)

  const metrics = useMemo(() => {
    const activeProducts = products.filter((product) => product.isActive).length
    const featuredProducts = products.filter((product) => product.isFeatured).length
    const lowStockProducts = products.filter((product) => product.stock > 0 && product.stock < 5).length
    const outOfStockProducts = products.filter((product) => product.stock === 0).length
    const activeUsers = users.filter((user) => user.isActive).length
    const adminUsers = users.filter((user) => user.role === 'admin').length
    return {
      activeProducts,
      featuredProducts,
      lowStockProducts,
      outOfStockProducts,
      activeUsers,
      adminUsers,
      pendingOrderNotifications
    }
  }, [products, users, pendingOrderNotifications])

  const analyticsOverview = useMemo(() => {
    const first = analyticsData[0] || emptyAnalyticsRow
    const latest = analyticsData[analyticsData.length - 1] || emptyAnalyticsRow
    const featuredProducts = Math.min(latest.featured_products, latest.total_products)
    const standardProducts = Math.max(latest.total_products - featuredProducts, 0)
    const orderTotal = latest.pending_orders + latest.approved_orders + latest.rejected_orders + latest.paid_orders

    return {
      first,
      latest,
      featuredProducts,
      standardProducts,
      orderTotal,
      productChange: latest.total_products - first.total_products,
      userChange: latest.total_users - first.total_users,
      productChangePercent: percentageChange(first.total_products, latest.total_products),
      userChangePercent: percentageChange(first.total_users, latest.total_users)
    }
  }, [analyticsData])

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userRaw = localStorage.getItem('user')
    if (!token || !userRaw) {
      setLoading(false)
      setError('Admin login required.')
      return
    }

    try {
      const user = JSON.parse(userRaw)
      if (user.role !== 'admin') {
        setLoading(false)
        setError('Admin privileges required.')
        return
      }
      setAuthorized(true)
    } catch {
      setLoading(false)
      setError('Invalid user session.')
    }
  }, [])

  useEffect(() => {
    if (!authorized) return

    if (activeTab === 'analytics') {
      void fetchAnalyticsData()
      return
    }

    void fetchOrderNotifications()

    if (activeTab === 'products') {
      void fetchProducts()
      return
    }
    if (activeTab === 'users') {
      void fetchUsers()
      return
    }
    if (activeTab === 'orders') {
      void fetchOrders()
      return
    }
  }, [authorized, activeTab])

  useEffect(() => {
    if (!authorized || activeTab !== 'orders') return

    const intervalId = window.setInterval(() => {
      void Promise.all([
        fetchOrders({ silent: true, setPageLoading: false }),
        fetchOrderNotifications({ silent: true })
      ])
    }, ORDER_POLLING_INTERVAL_MS)

    return () => window.clearInterval(intervalId)
  }, [authorized, activeTab])

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/api/products?limit=100&isActive=all`, { headers: authHeaders() })
      setProducts(response.data.data || [])
      setError('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load products.')
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const response = await axios.get(`${API_BASE_URL}/api/users`, { headers: authHeaders() })
      setUsers(response.data.data || [])
      setError('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load users.')
    } finally {
      setLoading(false)
    }
  }

  const fetchOrders = async (
    options: { silent?: boolean; setPageLoading?: boolean } = {}
  ) => {
    const { silent = false, setPageLoading = true } = options
    if (setPageLoading) setLoading(true)

    try {
      const response = await axios.get(`${API_BASE_URL}/api/orders/admin/list`, { headers: authHeaders() })
      const normalizedOrders = normalizeOrderRecords(response.data.data)
      setOrders(normalizedOrders)
      setOrderSummary(response.data.summary || {
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        paidCount: 0
      })
      if (!silent) setError('')
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setAuthorized(false)
        setSuccess('')
        setError('Session expired. Please sign in again.')
        return
      }
      if (!silent) {
        setError(err.response?.data?.message || 'Failed to load orders.')
      }
    } finally {
      if (setPageLoading) setLoading(false)
    }
  }

  const fetchOrderNotifications = async (options: { silent?: boolean } = {}) => {
    const { silent = false } = options

    try {
      const response = await axios.get(`${API_BASE_URL}/api/orders/admin/notifications`, { headers: authHeaders() })
      setPendingOrderNotifications(Number(response.data.data?.pendingCount || 0))
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setAuthorized(false)
        setSuccess('')
        setError('Session expired. Please sign in again.')
        return
      }
      if (!silent) {
        setPendingOrderNotifications(0)
      }
    }
  }

  const loadAnalyticsCsv = async () => {
    setAnalyticsDataLoading(true)
    try {
      const response = await fetch('/analytics_data_30days.csv')
      if (!response.ok) throw new Error('Analytics CSV unavailable')
      const rows = parseAnalyticsCsv(await response.text())
      setAnalyticsData(rows)
      setError('')
    } catch {
      setAnalyticsData([])
      setError((currentError) => currentError || 'Could not load the 30-day analytics file.')
    } finally {
      setAnalyticsDataLoading(false)
    }
  }

  const fetchAnalyticsData = async () => {
    setLoading(true)
    await loadAnalyticsCsv()
    setLoading(false)
  }

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  const resetAddState = () => {
    setForm(emptyForm)
    setAddPreview('')
    setAdding(false)
  }

  const closeEdit = () => {
    setEditing(null)
    setEditImage(null)
    setEditPreview('')
  }

  const openStorePreview = () => {
    window.open('/products', '_blank', 'noopener,noreferrer')
  }

  const openProductPreview = (id: string) => {
    window.open(`/product/${id}`, '_blank', 'noopener,noreferrer')
  }

  const refreshActiveTab = async () => {
    if (activeTab === 'products') {
      await fetchProducts()
      return
    }
    if (activeTab === 'users') {
      await fetchUsers()
      return
    }
    if (activeTab === 'orders') {
      await Promise.all([fetchOrders(), fetchOrderNotifications()])
      return
    }
    await fetchAnalyticsData()
  }

  const generateAnalyticsPdf = () => {
    if (!analyticsData.length) {
      setError('Analytics data is still loading. Please try again in a moment.')
      return
    }

    const reportWindow = window.open('', '_blank', 'width=1000,height=800')
    if (!reportWindow) {
      setError('Please allow pop-ups to generate the PDF report.')
      return
    }

    const { first, latest, productChange, userChange, productChangePercent, userChangePercent } = analyticsOverview
    const rows = analyticsData.map((row) => `
      <tr>
        <td>${escapeHtml(formatAnalyticsDate(row.date, { month: 'short', day: 'numeric', year: 'numeric' }))}</td>
        <td>${row.total_products}</td><td>${row.active_products}</td><td>${row.featured_products}</td><td>${row.stock_alerts}</td>
        <td>${row.total_users}</td><td>${row.active_users}</td><td>${row.pending_orders}</td><td>${row.approved_orders}</td><td>${row.paid_orders}</td>
      </tr>`).join('')

    reportWindow.document.write(`<!doctype html><html><head><title>BionicArm Analytics Report</title><style>
      @page { size: A4 landscape; margin: 16mm; }
      * { box-sizing: border-box; } body { margin: 0; font-family: Arial, sans-serif; color: #182033; background: #fff; }
      .brand { color: #6d4aff; font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
      h1 { margin: 6px 0 4px; font-size: 30px; } p { color: #68738a; margin: 0; }
      .header { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 18px; border-bottom: 2px solid #ecebff; }
      .date { text-align: right; font-size: 12px; } .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 22px 0; }
      .card { padding: 14px; border: 1px solid #e9eaf2; border-radius: 10px; background: #fafaff; } .label { color: #68738a; font-size: 11px; text-transform: uppercase; letter-spacing: .07em; }
      .value { margin-top: 7px; font-size: 24px; font-weight: 700; color: #6d4aff; } .delta { margin-top: 4px; color: #16a178; font-size: 12px; }
      h2 { margin: 24px 0 10px; font-size: 18px; } table { width: 100%; border-collapse: collapse; font-size: 9px; } th { text-align: left; background: #f0eeff; color: #423783; padding: 7px; } td { padding: 6px 7px; border-bottom: 1px solid #edf0f5; }
      .note { margin-top: 16px; padding: 12px 14px; background: #f7f6ff; border-left: 3px solid #6d4aff; font-size: 12px; line-height: 1.5; }
    </style></head><body>
      <div class="header"><div><div class="brand">BionicArm intelligence</div><h1>30-day analytics report</h1><p>Performance snapshot from ${escapeHtml(formatAnalyticsDate(first.date, { month: 'short', day: 'numeric', year: 'numeric' }))} to ${escapeHtml(formatAnalyticsDate(latest.date, { month: 'short', day: 'numeric', year: 'numeric' }))}</p></div><div class="date">Generated ${escapeHtml(new Date().toLocaleString())}</div></div>
      <div class="grid"><div class="card"><div class="label">Products</div><div class="value">${latest.total_products}</div><div class="delta">${productChange >= 0 ? '+' : ''}${productChange} since start</div></div><div class="card"><div class="label">Users</div><div class="value">${latest.total_users}</div><div class="delta">${userChange >= 0 ? '+' : ''}${userChange} since start</div></div><div class="card"><div class="label">Featured mix</div><div class="value">${latest.featured_products}/${latest.total_products}</div><div class="delta">${latest.stock_alerts} stock alert${latest.stock_alerts === 1 ? '' : 's'}</div></div><div class="card"><div class="label">Approved orders</div><div class="value">${latest.approved_orders}</div><div class="delta">${latest.paid_orders} paid · ${latest.pending_orders} pending</div></div></div>
      <div class="note"><strong>Analysis summary:</strong> Products moved from ${first.total_products} to ${latest.total_products} (${productChangePercent >= 0 ? '+' : ''}${productChangePercent}%), while users moved from ${first.total_users} to ${latest.total_users} (${userChangePercent >= 0 ? '+' : ''}${userChangePercent}%). The latest snapshot contains ${latest.featured_products} featured products and ${latest.stock_alerts} stock alert${latest.stock_alerts === 1 ? '' : 's'}.</div>
      <h2>Daily data table</h2><table><thead><tr><th>Date</th><th>Total products</th><th>Active products</th><th>Featured</th><th>Stock alerts</th><th>Total users</th><th>Active users</th><th>Pending</th><th>Approved</th><th>Paid</th></tr></thead><tbody>${rows}</tbody></table>
    </body></html>`)
    reportWindow.document.close()
    reportWindow.focus()
    reportWindow.setTimeout(() => reportWindow.print(), 300)
    setSuccess('PDF report is ready. Choose “Save as PDF” in the print dialog.')
    setError('')
  }

  const handleEditProduct = (product: Product) => {
    clearMessages()
    setPreviewProduct(null)
    setEditing({ ...product })
    setEditImage(null)
    setEditPreview('')
  }

  const validate = (payload: ProductForm, requireImage: boolean) => {
    if (!payload.productId.trim()) return 'Product ID is required.'
    if (!payload.name.trim() || payload.name.trim().length < 2) return 'Product name must be at least 2 characters.'
    if (!payload.description.trim() || payload.description.trim().length < 10) return 'Description must be at least 10 characters.'
    if (payload.shortDescription.trim().length > 200) return 'Short description cannot exceed 200 characters.'
    if (!payload.category) return 'Category is required.'
    if (payload.price <= 0) return 'Price must be greater than 0.'
    if (payload.originalPrice < 0) return 'Original price cannot be negative.'
    if (payload.stock < 0) return 'Stock cannot be negative.'
    if (requireImage && !payload.image) return 'Product image is required.'
    return ''
  }

  const handleAddImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setForm({ ...form, image: file })
    if (!file) {
      setAddPreview('')
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => setAddPreview((event.target?.result as string) || '')
    reader.readAsDataURL(file)
  }

  const handleEditImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    setEditImage(file)
    if (!file) {
      setEditPreview('')
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => setEditPreview((event.target?.result as string) || '')
    reader.readAsDataURL(file)
  }

  const addProduct = async () => {
    const validationError = validate(form, true)
    if (validationError) {
      setError(validationError)
      setSuccess('')
      return
    }

    setSaving(true)
    try {
      const data = new FormData()
      data.append('productId', form.productId.trim().toUpperCase())
      data.append('name', form.name.trim())
      data.append('description', form.description.trim())
      data.append('shortDescription', form.shortDescription.trim() || form.description.trim().slice(0, 120))
      data.append('price', String(form.price))
      if (form.originalPrice > 0) data.append('originalPrice', String(form.originalPrice))
      data.append('category', form.category)
      data.append('stock', String(form.stock))
      data.append('isFeatured', String(form.isFeatured))
      data.append('isActive', String(form.isActive))
      if (form.image) data.append('mainImage', form.image)

      await axios.post(`${API_BASE_URL}/api/products`, data, { headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' } })
      setSuccess('Product added successfully.')
      setError('')
      resetAddState()
      await fetchProducts()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add product.')
      setSuccess('')
    } finally {
      setSaving(false)
    }
  }

  const updateProduct = async () => {
    if (!editing) return

    const validationError = validate({
      productId: editing.productId,
      name: editing.name,
      description: editing.description,
      shortDescription: editing.shortDescription || '',
      price: editing.price,
      originalPrice: editing.originalPrice || 0,
      category: editing.category,
      stock: editing.stock,
      isFeatured: editing.isFeatured,
      isActive: editing.isActive,
      image: editImage
    }, false)

    if (validationError) {
      setError(validationError)
      setSuccess('')
      return
    }

    setSaving(true)
    try {
      const data = new FormData()
      data.append('name', editing.name.trim())
      data.append('description', editing.description.trim())
      data.append('shortDescription', (editing.shortDescription || '').trim() || editing.description.trim().slice(0, 120))
      data.append('price', String(editing.price))
      data.append('originalPrice', editing.originalPrice && editing.originalPrice > 0 ? String(editing.originalPrice) : '')
      data.append('category', editing.category)
      data.append('stock', String(editing.stock))
      data.append('isFeatured', String(editing.isFeatured))
      data.append('isActive', String(editing.isActive))
      if (editImage) data.append('mainImage', editImage)

      await axios.put(`${API_BASE_URL}/api/products/${editing._id}`, data, { headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' } })
      setSuccess('Product updated successfully.')
      setError('')
      closeEdit()
      await fetchProducts()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update product.')
      setSuccess('')
    } finally {
      setSaving(false)
    }
  }

  const deleteProduct = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return
    try {
      await axios.delete(`${API_BASE_URL}/api/products/${id}`, { headers: authHeaders() })
      setSuccess('Product deleted successfully.')
      setError('')
      if (previewProduct?._id === id) setPreviewProduct(null)
      await fetchProducts()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete product.')
      setSuccess('')
    }
  }

  const resetPassword = async (id: string) => {
    if (previewMode === 'user') return
    if (!window.confirm('Reset password to \"user123\"?')) return
    try {
      await axios.put(`${API_BASE_URL}/api/users/${id}/reset-password`, {}, { headers: authHeaders() })
      setSuccess('Password reset successfully.')
      setError('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reset password.')
      setSuccess('')
    }
  }

  const approveOrder = async (id: string) => {
    if (previewMode === 'user') {
      setError('Switch to Admin Preview mode to approve orders.')
      setSuccess('')
      return
    }
    const adminNote = window.prompt('Optional approval note for this order:', '') ?? ''
    setOrderActionId(id)
    setOrderActionType('approve')
    try {
      await axios.patch(
        `${API_BASE_URL}/api/orders/admin/${id}/approve`,
        { adminNote: adminNote.trim() },
        { headers: authHeaders() }
      )
      setSuccess('Order approved successfully.')
      setError('')
      await Promise.all([
        fetchOrders({ setPageLoading: false }),
        fetchOrderNotifications()
      ])
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to approve order.')
      setSuccess('')
    } finally {
      setOrderActionId(null)
      setOrderActionType(null)
    }
  }

  const rejectOrder = async (id: string) => {
    if (previewMode === 'user') {
      setError('Switch to Admin Preview mode to reject orders.')
      setSuccess('')
      return
    }
    if (!window.confirm('Reject this order request?')) return
    const adminNote = window.prompt('Optional rejection reason for this order:', '') ?? ''
    setOrderActionId(id)
    setOrderActionType('reject')
    try {
      await axios.patch(
        `${API_BASE_URL}/api/orders/admin/${id}/reject`,
        { adminNote: adminNote.trim() },
        { headers: authHeaders() }
      )
      setSuccess('Order rejected successfully.')
      setError('')
      await Promise.all([
        fetchOrders({ setPageLoading: false }),
        fetchOrderNotifications()
      ])
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to reject order.')
      setSuccess('')
    } finally {
      setOrderActionId(null)
      setOrderActionType(null)
    }
  }

  if (loading) {
    return <div className="admin-page"><div className="container"><div className="loading-container"><div className="loading"></div><p>Loading admin panel...</p></div></div></div>
  }

  if (!authorized) {
    return (
      <div className="admin-page">
        <div className="container">
          <div className="admin-content">
            <h2>Access denied</h2>
            <p>{error || 'Admin privileges required.'}</p>
            <div className="admin-toolbar-actions" style={{ marginTop: '16px' }}>
              <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
              <Link to="/" className="btn btn-secondary btn-sm">Back to Home</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const activePreviewProducts = products.filter((product) => product.isActive)

  return (
    <div className={`admin-page ${activeTab === 'analytics' ? 'admin-page-analytics' : ''}`}>
      <div className="container">
        <div className="admin-header"><h1>Admin Dashboard</h1><p>Manage products, users, and monitor store health with live preview modes</p></div>

        {(error || success) && <div className="admin-alerts">{error && <div className="admin-alert admin-alert-error">{error}</div>}{success && <div className="admin-alert admin-alert-success">{success}</div>}</div>}

        <div className="admin-toolbar">
          <div className="preview-toggle">
            <button className={`preview-btn ${previewMode === 'admin' ? 'active' : ''}`} onClick={() => setPreviewMode('admin')}>Admin Preview</button>
            <button className={`preview-btn ${previewMode === 'user' ? 'active' : ''}`} onClick={() => setPreviewMode('user')}>User Preview</button>
          </div>
          <div className="admin-toolbar-actions">
            <button className="btn btn-secondary btn-sm" onClick={openStorePreview}>Open User Website Preview</button>
            <button className="btn btn-primary btn-sm" onClick={() => void refreshActiveTab()}>Refresh Current Tab</button>
          </div>
        </div>

        <p className="preview-hint">{previewMode === 'admin' ? 'Admin Preview: full editing enabled.' : 'User Preview: read-only mode. Editing buttons are disabled.'}</p>

        <div className="admin-summary-grid">
          <div className="admin-summary-card"><p className="admin-summary-title">Total Products</p><p className="admin-summary-value">{products.length}</p><p className="admin-summary-meta">{metrics.activeProducts} active</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Stock Alerts</p><p className="admin-summary-value">{metrics.lowStockProducts + metrics.outOfStockProducts}</p><p className="admin-summary-meta">{metrics.outOfStockProducts} out of stock</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Featured Products</p><p className="admin-summary-value">{metrics.featuredProducts}</p><p className="admin-summary-meta">Highlighted on home page</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Users</p><p className="admin-summary-value">{users.length}</p><p className="admin-summary-meta">{metrics.activeUsers} active, {metrics.adminUsers} admins</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Pending Orders</p><p className="admin-summary-value">{metrics.pendingOrderNotifications}</p><p className="admin-summary-meta">Awaiting admin approval</p></div>
        </div>

        <div className="admin-tabs">
          <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>Products</button>
          <button className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>
          <button className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>
            Orders {pendingOrderNotifications > 0 ? `(${pendingOrderNotifications})` : ''}
          </button>
          <button className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>Analytics</button>
        </div>

        <div className={`admin-content ${activeTab === 'analytics' ? 'analytics-content-shell' : ''}`}>
          {activeTab === 'products' && (
            <div className="products-management">
              <div className="section-header">
                <h2>Product Management</h2>
                {previewMode === 'admin' ? <button className="btn btn-primary" onClick={() => { clearMessages(); setAdding(true) }}>Add New Product</button> : <span className="readonly-note">Read-only in User Preview mode</span>}
              </div>

              {previewMode === 'admin' ? (
                <div className="products-table">
                  <table>
                    <thead><tr><th>Image</th><th>Product ID</th><th>Name</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product._id}>
                          <td><img src={imageUrl(product.mainImage)} alt={product.name} className="product-thumb" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-product.svg' }} /></td>
                          <td>{product.productId}</td><td>{product.name}</td><td>{toMoney(product.price)}</td><td>{product.stock}</td>
                          <td><div className="status-stack"><span className={`status-chip ${product.isActive ? 'active' : 'inactive'}`}>{product.isActive ? 'Active' : 'Inactive'}</span><span className={`status-chip ${product.isFeatured ? 'featured' : 'not-featured'}`}>{product.isFeatured ? 'Featured' : 'Standard'}</span></div></td>
                          <td><div className="table-actions"><button className="btn btn-secondary btn-sm" onClick={() => setPreviewProduct(product)}>Quick View</button><button className="btn btn-secondary btn-sm" onClick={() => handleEditProduct(product)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => void deleteProduct(product._id)}>Delete</button></div></td>
                        </tr>
                      ))}
                      {products.length === 0 && <tr><td colSpan={7}><div className="empty-state"><h3>No products found</h3><p>Add products from this page.</p></div></td></tr>}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="admin-user-preview">
                  <div className="admin-user-preview-grid">
                    {activePreviewProducts.map((product) => (
                      <div key={product._id} className="admin-preview-card">
                        <img src={imageUrl(product.mainImage)} alt={product.name} className="admin-preview-image" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-product.svg' }} />
                        <div className="admin-preview-content">
                          <div className="admin-preview-top"><h3>{product.name}</h3><span className="admin-preview-id">{product.productId}</span></div>
                          <p className="admin-preview-text">{product.shortDescription || product.description}</p>
                          <div className="admin-preview-row"><span>{toMoney(product.price)}</span><span className={product.stock > 0 ? 'in-stock' : 'out-of-stock'}>{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span></div>
                          <div className="admin-preview-actions"><button className="btn btn-secondary btn-sm" onClick={() => setPreviewProduct(product)}>Quick Details</button><button className="btn btn-primary btn-sm" onClick={() => openProductPreview(product._id)}>Open Product Page</button></div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {activePreviewProducts.length === 0 && <div className="empty-state"><h3>No active products for user preview</h3><p>Activate products in Admin Preview mode first.</p></div>}
                </div>
              )}
            </div>
          )}

          {activeTab === 'users' && (
            <div className="users-management">
              <div className="section-header"><h2>User Management</h2>{previewMode === 'user' && <span className="readonly-note">Read-only in User Preview mode</span>}</div>
              <div className="users-table">
                <table>
                  <thead><tr><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td>{user.username}</td><td>{user.email}</td><td><span className={`role ${user.role}`}>{user.role}</span></td><td><span className={`status ${user.isActive ? 'active' : 'inactive'}`}>{user.isActive ? 'Active' : 'Inactive'}</span></td><td>{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td>{previewMode === 'admin' ? <button className="btn btn-secondary btn-sm" onClick={() => void resetPassword(user._id)}>Reset Password</button> : <span className="readonly-note">Read-only</span>}</td>
                      </tr>
                    ))}
                    {users.length === 0 && <tr><td colSpan={6}><div className="empty-state"><h3>No users found</h3><p>Users will appear here.</p></div></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="orders-management">
              <div className="section-header">
                <h2>Order Approval Queue</h2>
                {previewMode === 'user' && <span className="readonly-note">Read-only in User Preview mode</span>}
              </div>

              <div className="admin-summary-grid">
                <div className="admin-summary-card"><p className="admin-summary-title">Pending</p><p className="admin-summary-value">{orderSummary.pendingCount}</p><p className="admin-summary-meta">Needs approval</p></div>
                <div className="admin-summary-card"><p className="admin-summary-title">Approved</p><p className="admin-summary-value">{orderSummary.approvedCount}</p><p className="admin-summary-meta">Waiting for payment</p></div>
                <div className="admin-summary-card"><p className="admin-summary-title">Rejected</p><p className="admin-summary-value">{orderSummary.rejectedCount}</p><p className="admin-summary-meta">Declined requests</p></div>
                <div className="admin-summary-card"><p className="admin-summary-title">Paid</p><p className="admin-summary-value">{orderSummary.paidCount}</p><p className="admin-summary-meta">Payment completed</p></div>
              </div>

              <div className="orders-table">
                <table>
                  <thead>
                    <tr>
                      <th>Requested</th>
                      <th>Customer</th>
                      <th>Custom Specs</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Approval</th>
                      <th>Payment</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const approvalStatus = normalizeApprovalStatus(order.approvalStatus)
                      const paymentStatus = normalizePaymentStatus(order.paymentStatus, approvalStatus)
                      const canModerate = approvalStatus === 'pending'
                      const isBusy = orderActionId === order._id

                      return (
                        <tr key={order._id}>
                          <td>{new Date(order.createdAt).toLocaleString()}</td>
                          <td>
                            <div className="admin-order-customer">
                              <strong>{order.user?.username || 'Unknown user'}</strong>
                              <span>{order.user?.email || 'No email'}</span>
                            </div>
                          </td>
                          <td>{`${order.handSize} / ${order.region} / ${order.country} / ${order.color}`}</td>
                          <td>
                            <div className="admin-order-items">
                              {order.items.slice(0, 2).map((item, index) => (
                                <p key={`${order._id}-${item.productId || index}`}>{item.name} x{item.quantity}</p>
                              ))}
                              {order.items.length > 2 && <p>+{order.items.length - 2} more</p>}
                            </div>
                          </td>
                          <td>{toMoney(order.subtotal)}</td>
                          <td>
                            <span className={`status-chip order-${approvalStatus}`}>{approvalStatus}</span>
                            {order.adminNote && <p className="order-note">{order.adminNote}</p>}
                          </td>
                          <td>
                            <span className={`status-chip payment-${paymentStatus}`}>
                              {paymentStatus === 'not_allowed' ? 'not allowed' : paymentStatus}
                            </span>
                            {order.paymentMethod && <p className="order-note">{order.paymentMethod}</p>}
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="btn btn-primary btn-sm"
                                onClick={() => void approveOrder(order._id)}
                                disabled={!canModerate || previewMode !== 'admin' || isBusy}
                              >
                                {isBusy && orderActionType === 'approve' ? 'Approving...' : 'Approve'}
                              </button>
                              <button
                                className="btn btn-danger btn-sm"
                                onClick={() => void rejectOrder(order._id)}
                                disabled={!canModerate || previewMode !== 'admin' || isBusy}
                              >
                                {isBusy && orderActionType === 'reject' ? 'Rejecting...' : 'Reject'}
                              </button>
                            </div>
                            {previewMode !== 'admin' && <span className="readonly-note">Switch to Admin Preview</span>}
                            {!canModerate && <span className="readonly-note">No action</span>}
                          </td>
                        </tr>
                      )
                    })}
                    {orders.length === 0 && <tr><td colSpan={8}><div className="empty-state"><h3>No orders found</h3><p>Incoming user requests will appear here.</p></div></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="analytics-dashboard modern-analytics">
              <div className="analytics-grid-overlay" aria-hidden="true"></div>
              <div className="analytics-orbit analytics-orbit-one" aria-hidden="true"></div>
              <div className="analytics-orbit analytics-orbit-two" aria-hidden="true"></div>
              <div className="analytics-hero">
                <div>
                  <span className="analytics-eyebrow"><span className="live-dot snapshot-dot"></span> Bionic intelligence · snapshot</span>
                  <h2>Data with a <span>pulse.</span></h2>
                  <p>Your store signals, growth and opportunities—translated into one intelligent command center.</p>
                </div>
                <div className="analytics-hero-actions">
                  <button className="analytics-reload-btn" onClick={() => void loadAnalyticsCsv()} disabled={analyticsDataLoading}>Reload CSV <span>↻</span></button>
                  <button className="analytics-summary-btn" onClick={() => setShowAnalyticsSummary((visible) => !visible)}>{showAnalyticsSummary ? 'Hide' : 'View'} Analysis Summary</button>
                  <button className="btn btn-primary btn-sm pdf-btn" onClick={generateAnalyticsPdf} disabled={analyticsDataLoading || !analyticsData.length}>Generate PDF <span>↗</span></button>
                </div>
              </div>

              <div className="analytics-status-strip">
                <div><span>Dataset status</span><strong><i className="status-pulse status-static"></i> Static snapshot ready</strong></div>
                <div><span>Data window</span><strong>{formatAnalyticsDate(analyticsOverview.first.date)} — {formatAnalyticsDate(analyticsOverview.latest.date)}</strong></div>
                <div><span>Update mode</span><strong>Manual only</strong></div>
                <div><span>Data source</span><strong>analytics_data_30days.csv</strong></div>
              </div>

              {analyticsDataLoading && <div className="analytics-loading"><span className="mini-spinner"></span> Loading 30-day analytics data…</div>}

              <div className="analytics-kpi-grid">
                <div className="analytics-kpi kpi-purple"><div className="kpi-top"><span>Total products</span><span className="kpi-icon">◫</span></div><div className="kpi-value-row"><strong>{analyticsOverview.latest.total_products}</strong><div className="kpi-spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><small>{analyticsOverview.productChange >= 0 ? '+' : ''}{analyticsOverview.productChange} vs first day</small></div>
                <div className="analytics-kpi kpi-blue"><div className="kpi-top"><span>Active users</span><span className="kpi-icon">◎</span></div><div className="kpi-value-row"><strong>{analyticsOverview.latest.active_users}</strong><div className="kpi-spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><small>{analyticsOverview.userChangePercent >= 0 ? '+' : ''}{analyticsOverview.userChangePercent}% growth</small></div>
                <div className="analytics-kpi kpi-orange"><div className="kpi-top"><span>Featured products</span><span className="kpi-icon">✦</span></div><div className="kpi-value-row"><strong>{analyticsOverview.featuredProducts}</strong><div className="kpi-spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><small>{analyticsOverview.latest.stock_alerts} stock alert{analyticsOverview.latest.stock_alerts === 1 ? '' : 's'}</small></div>
                <div className="analytics-kpi kpi-green"><div className="kpi-top"><span>Order signals</span><span className="kpi-icon">↗</span></div><div className="kpi-value-row"><strong>{analyticsOverview.orderTotal}</strong><div className="kpi-spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div></div><small>{analyticsOverview.latest.approved_orders} approved · {analyticsOverview.latest.paid_orders} paid</small></div>
              </div>

              {showAnalyticsSummary && (
                <div className="analysis-summary-panel">
                  <div className="summary-panel-heading"><div className="summary-title-wrap"><span className="summary-ai-mark">✦</span><div><span className="analytics-eyebrow">Intelligence brief</span><h3>What your data is saying</h3></div></div><span className="summary-date">{formatAnalyticsDate(analyticsOverview.first.date)} — {formatAnalyticsDate(analyticsOverview.latest.date)}</span></div>
                  <div className="summary-insights">
                    <div><span className="insight-number">01</span><p><strong>Product momentum</strong> grew from {analyticsOverview.first.total_products} to {analyticsOverview.latest.total_products} products, a {analyticsOverview.productChangePercent}% lift across the period.</p></div>
                    <div><span className="insight-number">02</span><p><strong>Audience is building</strong> with {analyticsOverview.latest.total_users} users and {analyticsOverview.latest.active_users} active users in the latest snapshot.</p></div>
                    <div><span className="insight-number">03</span><p><strong>Next opportunity:</strong> {analyticsOverview.latest.pending_orders > 0 ? `${analyticsOverview.latest.pending_orders} pending order${analyticsOverview.latest.pending_orders === 1 ? '' : 's'} need attention.` : analyticsOverview.latest.paid_orders === 0 ? 'Convert approved interest into completed payments.' : 'Keep the approved-to-paid journey moving.'}</p></div>
                  </div>
                </div>
              )}

              {analyticsData.length > 0 ? (
                <div className="analytics-chart-grid">
                  <section className="analytics-chart-card trend-card"><div className="chart-card-heading"><div><span className="chart-kicker">Growth over time</span><h3>Products & users</h3></div><span className="chart-period">30 DAYS</span></div><TrendChart data={analyticsData} /></section>
                  <section className="analytics-chart-card mix-card"><div className="chart-card-heading"><div><span className="chart-kicker">Current portfolio</span><h3>Product mix</h3></div><span className="chart-period">LATEST</span></div><PortfolioMixChart total={analyticsOverview.latest.total_products} featured={analyticsOverview.featuredProducts} /></section>
                  <section className="analytics-chart-card operations-card"><div className="chart-card-heading"><div><span className="chart-kicker">Store pulse</span><h3>Operations snapshot</h3></div><span className="chart-period">LATEST</span></div><OperationsBarChart row={analyticsOverview.latest} /></section>
                </div>
              ) : (
                <div className="analytics-empty"><span>◌</span><h3>No CSV snapshot loaded</h3><p>Refresh this tab to load the 30-day analytics file.</p></div>
              )}

              <div className="analytics-footer-note"><span>✦</span><p>Source: <strong>analytics_data_30days.csv</strong> · Data is visualized as daily snapshots, not individual transactions.</p></div>
            </div>
          )}
        </div>

        {previewProduct && (
          <div className="preview-detail-panel">
            <div className="preview-detail-header"><h3>Quick Product Details</h3><button className="modal-close" onClick={() => setPreviewProduct(null)}>x</button></div>
            <div className="preview-detail-content">
              <img src={imageUrl(previewProduct.mainImage)} alt={previewProduct.name} className="preview-detail-image" onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-product.svg' }} />
              <div className="preview-detail-meta">
                <h4>{previewProduct.name}</h4>
                <p><strong>ID:</strong> {previewProduct.productId}</p>
                <p><strong>Category:</strong> {previewProduct.category}</p>
                <p><strong>Price:</strong> {toMoney(previewProduct.price)}</p>
                <p><strong>Stock:</strong> {previewProduct.stock}</p>
                <p>{previewProduct.shortDescription || previewProduct.description}</p>
                <div className="preview-detail-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => openProductPreview(previewProduct._id)}>Open Full Product Page</button>
                  {previewMode === 'admin' && <button className="btn btn-primary btn-sm" onClick={() => handleEditProduct(previewProduct)}>Edit This Product</button>}
                </div>
              </div>
            </div>
          </div>
        )}

        {adding && (
          <div className="modal-overlay" onClick={resetAddState}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h3>Add New Product</h3><button className="modal-close" onClick={resetAddState}>x</button></div>
              <div className="modal-body">
                <div className="form-group"><label>Product ID</label><input type="text" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} /></div>
                <div className="form-group"><label>Name</label><input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-row"><div className="form-group"><label>Price ($)</label><input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} /></div><div className="form-group"><label>Original Price ($)</label><input type="number" min="0" step="0.01" value={form.originalPrice} onChange={(e) => setForm({ ...form, originalPrice: parseFloat(e.target.value) || 0 })} /></div></div>
                <div className="form-row"><div className="form-group"><label>Stock</label><input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value, 10) || 0 })} /></div><div className="form-group"><label>Category</label><select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select category</option><option value="bionic-arm">Bionic Arm</option><option value="prosthetic-hand">Prosthetic Hand</option><option value="accessories">Accessories</option><option value="spare-parts">Spare Parts</option><option value="other">Other</option></select></div></div>
                <div className="form-group"><label>Short Description (max 200 chars)</label><input type="text" maxLength={200} value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} /></div>
                <div className="form-group"><label>Description</label><textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div className="form-group"><label>Image</label><input type="file" accept="image/*" onChange={handleAddImage} /></div>
                {addPreview && <div className="image-preview"><img src={addPreview} alt="Preview" /></div>}
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /><span>Featured Product</span></label></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /><span>Active Product</span></label></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={resetAddState}>Cancel</button><button className="btn btn-primary" onClick={() => void addProduct()} disabled={saving}>{saving ? 'Saving...' : 'Add Product'}</button></div>
            </div>
          </div>
        )}

        {editing && (
          <div className="modal-overlay" onClick={closeEdit}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header"><h3>Edit Product</h3><button className="modal-close" onClick={closeEdit}>x</button></div>
              <div className="modal-body">
                <div className="form-group"><label>Product ID</label><input type="text" value={editing.productId} disabled /></div>
                <div className="form-group"><label>Name</label><input type="text" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
                <div className="form-row"><div className="form-group"><label>Price ($)</label><input type="number" min="0" step="0.01" value={editing.price} onChange={(e) => setEditing({ ...editing, price: parseFloat(e.target.value) || 0 })} /></div><div className="form-group"><label>Original Price ($)</label><input type="number" min="0" step="0.01" value={editing.originalPrice || 0} onChange={(e) => setEditing({ ...editing, originalPrice: parseFloat(e.target.value) || 0 })} /></div></div>
                <div className="form-row"><div className="form-group"><label>Stock</label><input type="number" min="0" value={editing.stock} onChange={(e) => setEditing({ ...editing, stock: parseInt(e.target.value, 10) || 0 })} /></div><div className="form-group"><label>Category</label><select value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}><option value="bionic-arm">Bionic Arm</option><option value="prosthetic-hand">Prosthetic Hand</option><option value="accessories">Accessories</option><option value="spare-parts">Spare Parts</option><option value="other">Other</option></select></div></div>
                <div className="form-group"><label>Short Description (max 200 chars)</label><input type="text" maxLength={200} value={editing.shortDescription || ''} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} /></div>
                <div className="form-group"><label>Description</label><textarea rows={4} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
                <div className="form-group"><label>Current Image</label><div className="image-preview"><img src={editPreview || imageUrl(editing.mainImage)} alt={editing.name} onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder-product.svg' }} /></div></div>
                <div className="form-group"><label>Replace Image</label><input type="file" accept="image/*" onChange={handleEditImage} /></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} /><span>Featured Product</span></label></div>
                <div className="form-group"><label className="checkbox-label"><input type="checkbox" checked={editing.isActive} onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })} /><span>Active Product</span></label></div>
              </div>
              <div className="modal-footer"><button className="btn btn-secondary" onClick={closeEdit}>Cancel</button><button className="btn btn-primary" onClick={() => void updateProduct()} disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Admin
