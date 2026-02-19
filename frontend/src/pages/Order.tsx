import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'
const ORDER_POLLING_INTERVAL_MS = 10000

interface CatalogOptions {
  handSizes: string[]
  regions: string[]
  countries: string[]
  colors: string[]
  paymentMethods: string[]
}

interface CartItem {
  _id: string
  product: {
    _id: string
    name: string
    productId?: string
    mainImage: string
    price: number
  }
  quantity: number
}

interface CartData {
  items: CartItem[]
  subtotal: number
  total: number
  totalItems: number
}

interface OrderItem {
  productId: string
  name: string
  quantity: number
  unitPrice: number
}

interface MyOrder {
  _id: string
  approvalStatus: 'pending' | 'approved' | 'rejected'
  paymentStatus: 'not_allowed' | 'pending' | 'completed'
  handSize: string
  region: string
  country: string
  color: string
  subtotal: number
  totalItems: number
  adminNote?: string
  paymentMethod?: string
  createdAt: string
  items: OrderItem[]
}

const authHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const normalizeApprovalStatus = (status?: string): MyOrder['approvalStatus'] => {
  if (status === 'approved' || status === 'rejected') return status
  return 'pending'
}

const normalizePaymentStatus = (
  status: string | undefined,
  approvalStatus: MyOrder['approvalStatus']
): MyOrder['paymentStatus'] => {
  if (status === 'completed') return 'completed'
  if (approvalStatus === 'approved') return 'pending'
  return 'not_allowed'
}

const normalizeOrder = (order: any): MyOrder => {
  const approvalStatus = normalizeApprovalStatus(order?.approvalStatus)
  const paymentStatus = normalizePaymentStatus(order?.paymentStatus, approvalStatus)

  return {
    _id: String(order?._id || ''),
    approvalStatus,
    paymentStatus,
    handSize: String(order?.handSize || ''),
    region: String(order?.region || ''),
    country: String(order?.country || ''),
    color: String(order?.color || ''),
    subtotal: Number(order?.subtotal || 0),
    totalItems: Number(order?.totalItems || 0),
    adminNote: typeof order?.adminNote === 'string' ? order.adminNote : '',
    paymentMethod: typeof order?.paymentMethod === 'string' ? order.paymentMethod : '',
    createdAt: String(order?.createdAt || ''),
    items: Array.isArray(order?.items) ? order.items : []
  }
}

const normalizeOrders = (input: any): MyOrder[] => {
  if (!Array.isArray(input)) return []
  return input.map(normalizeOrder)
}

const Order: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(true)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [catalog, setCatalog] = useState<CatalogOptions>({
    handSizes: [],
    regions: [],
    countries: [],
    colors: [],
    paymentMethods: []
  })
  const [cart, setCart] = useState<CartData>({
    items: [],
    subtotal: 0,
    total: 0,
    totalItems: 0
  })
  const [orders, setOrders] = useState<MyOrder[]>([])
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState({
    handSize: '',
    region: '',
    country: '',
    color: '',
    customerNote: ''
  })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setIsAuthenticated(false)
      setLoading(false)
      return
    }

    void refreshData()
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return

    const intervalId = window.setInterval(() => {
      void (async () => {
        try {
          const response = await axios.get(`${API_BASE_URL}/api/orders/my`, { headers: authHeaders() })
          setOrders(normalizeOrders(response.data.data))
        } catch (err: any) {
          const statusCode = Number(err.response?.status || 0)
          if (statusCode === 401 || statusCode === 403) {
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            setIsAuthenticated(false)
            setSuccess('')
            setError('Session expired. Please sign in again.')
          }
        }
      })()
    }, ORDER_POLLING_INTERVAL_MS)

    return () => window.clearInterval(intervalId)
  }, [isAuthenticated])

  const refreshData = async () => {
    setLoading(true)
    try {
      const [catalogRes, cartRes, ordersRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/orders/catalog`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/api/cart`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/api/orders/my`, { headers: authHeaders() })
      ])

      const catalogData = catalogRes.data.data || {}
      setCatalog({
        handSizes: catalogData.handSizes || [],
        regions: catalogData.regions || [],
        countries: catalogData.countries || [],
        colors: catalogData.colors || [],
        paymentMethods: catalogData.paymentMethods || []
      })

      setCart({
        items: cartRes.data.data?.items || [],
        subtotal: Number(cartRes.data.data?.subtotal || 0),
        total: Number(cartRes.data.data?.total || 0),
        totalItems: Number(cartRes.data.data?.totalItems || 0)
      })

      setOrders(normalizeOrders(ordersRes.data.data))
      setError('')
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setIsAuthenticated(false)
        setError('Session expired. Please sign in again.')
        return
      }
      setError(err.response?.data?.message || 'Failed to load order data.')
    } finally {
      setLoading(false)
    }
  }

  const canSubmit = useMemo(() => {
    return (
      !!formData.handSize &&
      !!formData.region &&
      !!formData.country &&
      !!formData.color &&
      cart.items.length > 0
    )
  }, [formData, cart.items.length])

  const submitBlockReason = useMemo(() => {
    const missing: string[] = []
    if (!formData.handSize) missing.push('hand size')
    if (!formData.region) missing.push('region')
    if (!formData.country) missing.push('country')
    if (!formData.color) missing.push('color')
    if (cart.items.length === 0) missing.push('at least one product in cart')

    if (missing.length === 0) return ''
    return `Complete: ${missing.join(', ')}.`
  }, [formData, cart.items.length])

  const submitOrderRequest = async () => {
    if (!canSubmit) {
      setSuccess('')
      setError(submitBlockReason || 'Please complete all required fields before submitting.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/orders`,
        {
          handSize: formData.handSize,
          region: formData.region,
          country: formData.country,
          color: formData.color,
          customerNote: formData.customerNote
        },
        { headers: authHeaders() }
      )

      const createdOrder = normalizeOrder(response.data?.data)
      if (createdOrder._id) {
        setOrders((prev) => [
          createdOrder,
          ...prev.filter((order) => order._id !== createdOrder._id)
        ])
      }

      setSuccess('Order request submitted. Waiting for admin approval.')
      setFormData({
        handSize: '',
        region: '',
        country: '',
        color: '',
        customerNote: ''
      })
      await refreshData()
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setIsAuthenticated(false)
        setError('Session expired. Please sign in again.')
        return
      }
      setError(err.response?.data?.message || 'Failed to submit order request.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="order-page">
        <div className="container">
          <div className="order-panel">
            <h1>Create Order</h1>
            <p>Please sign in to create and track orders.</p>
            <div className="admin-toolbar-actions" style={{ marginTop: '14px' }}>
              <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
              <Link to="/products" className="btn btn-secondary btn-sm">Browse Products</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="order-page">
        <div className="container">
          <div className="loading-container">
            <div className="loading"></div>
            <p>Loading order setup...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="order-page">
      <div className="container">
        <div className="order-header">
          <h1>Custom Order Request</h1>
          <p>Submit your arm customization request. Admin approval is required before payment.</p>
        </div>

        {(error || success) && (
          <div className="admin-alerts">
            {error && <div className="admin-alert admin-alert-error">{error}</div>}
            {success && <div className="admin-alert admin-alert-success">{success}</div>}
          </div>
        )}

        <div className="order-grid">
          <div className="order-panel">
            <h2>Order Form</h2>
            <div className="form-group">
              <label htmlFor="handSize">Hand Size</label>
              <select
                id="handSize"
                value={formData.handSize}
                onChange={(e) => setFormData({ ...formData, handSize: e.target.value })}
              >
                <option value="">Select hand size</option>
                {catalog.handSizes.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="region">Region</label>
              <select
                id="region"
                value={formData.region}
                onChange={(e) => setFormData({ ...formData, region: e.target.value })}
              >
                <option value="">Select region</option>
                {catalog.regions.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="country">Country</label>
              <select
                id="country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              >
                <option value="">Select country</option>
                {catalog.countries.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="color">Color</label>
              <select
                id="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              >
                <option value="">Select color</option>
                {catalog.colors.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="customerNote">Order Note (Optional)</label>
              <textarea
                id="customerNote"
                rows={4}
                maxLength={500}
                value={formData.customerNote}
                onChange={(e) => setFormData({ ...formData, customerNote: e.target.value })}
                placeholder="Add extra details for admin review..."
              />
            </div>

            <button
              className="btn btn-primary btn-full"
              type="button"
              disabled={submitting || !canSubmit}
              onClick={() => void submitOrderRequest()}
            >
              {submitting ? 'Submitting...' : 'Submit For Admin Approval'}
            </button>
            {!canSubmit && (
              <p className="readonly-note" style={{ marginTop: '8px', display: 'block' }}>
                {submitBlockReason}
              </p>
            )}
            {cart.items.length === 0 && (
              <div className="admin-toolbar-actions" style={{ marginTop: '10px' }}>
                <Link to="/products" className="btn btn-secondary btn-sm">Go to Products</Link>
                <Link to="/cart" className="btn btn-primary btn-sm">Open Cart</Link>
              </div>
            )}
          </div>

          <div className="order-panel">
            <div className="section-header">
              <h2>Cart Snapshot</h2>
              <button className="btn btn-secondary btn-sm" onClick={() => void refreshData()}>
                Refresh Cart
              </button>
            </div>
            {cart.items.length === 0 ? (
              <div className="empty-state">
                <h3>Your cart is empty</h3>
                <p>Add products before creating an order request.</p>
                <Link to="/products" className="btn btn-secondary btn-sm">Go to Products</Link>
              </div>
            ) : (
              <div className="order-cart-list">
                {cart.items.map((item) => (
                    <div key={item._id} className="order-cart-item">
                      <div>
                        <strong>{item.product.name}</strong>
                        <p>ID: {item.product.productId || item.product._id}</p>
                      </div>
                      <div className="order-cart-item-right">
                        <span>x{item.quantity}</span>
                      <span>${(item.product.price * item.quantity).toLocaleString()}</span>
                    </div>
                  </div>
                ))}

                <div className="order-cart-total">
                  <span>Total Items: {cart.totalItems}</span>
                  <strong>${cart.total.toLocaleString()}</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="order-panel order-history-panel">
          <div className="section-header">
            <h2>My Orders</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => void refreshData()}>
              Refresh
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="empty-state">
              <h3>No orders yet</h3>
              <p>Submit your first order request above.</p>
            </div>
          ) : (
            <div className="orders-table">
              <table>
                <thead>
                  <tr>
                    <th>Created</th>
                    <th>Custom Specs</th>
                    <th>Approval</th>
                    <th>Payment</th>
                    <th>Total</th>
                    <th>Items</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => {
                    const approvalStatus = order.approvalStatus
                    const paymentStatus = order.paymentStatus

                    return (
                      <tr key={order._id}>
                        <td>{new Date(order.createdAt).toLocaleString()}</td>
                        <td>{`${order.handSize} / ${order.region} / ${order.country} / ${order.color}`}</td>
                        <td>
                          <span className={`status-chip order-${approvalStatus}`}>
                            {approvalStatus}
                          </span>
                          {order.adminNote && <p className="order-note">{order.adminNote}</p>}
                        </td>
                        <td>
                          <span className={`status-chip payment-${paymentStatus}`}>
                            {paymentStatus === 'not_allowed' ? 'not allowed' : paymentStatus}
                          </span>
                          {order.paymentMethod && <p className="order-note">{order.paymentMethod}</p>}
                        </td>
                        <td>${order.subtotal.toLocaleString()}</td>
                        <td>{order.totalItems}</td>
                        <td>
                          {approvalStatus === 'approved' && paymentStatus !== 'completed' ? (
                            <Link to={`/payment/${order._id}`} className="btn btn-primary btn-sm">
                              Go to Payment
                            </Link>
                          ) : (
                            <span className="readonly-note">No action</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Order
