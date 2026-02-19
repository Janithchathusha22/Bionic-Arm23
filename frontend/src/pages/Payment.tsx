import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'

interface OrderItem {
  _id?: string
  productId: string
  name: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

interface OrderData {
  _id: string
  approvalStatus: 'pending' | 'approved' | 'rejected'
  paymentStatus: 'not_allowed' | 'pending' | 'completed'
  paymentMethod?: string
  paymentReference?: string
  handSize: string
  region: string
  country: string
  color: string
  subtotal: number
  totalItems: number
  items: OrderItem[]
  adminNote?: string
  createdAt: string
  paidAt?: string
}

interface CatalogOptions {
  paymentMethods: string[]
}

const authHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const normalizeApprovalStatus = (status?: string): OrderData['approvalStatus'] => {
  if (status === 'approved' || status === 'rejected') return status
  return 'pending'
}

const normalizePaymentStatus = (
  status: string | undefined,
  approvalStatus: OrderData['approvalStatus']
): OrderData['paymentStatus'] => {
  if (status === 'completed') return 'completed'
  if (approvalStatus === 'approved') return 'pending'
  return 'not_allowed'
}

const normalizeOrderData = (order: any): OrderData => {
  const approvalStatus = normalizeApprovalStatus(order?.approvalStatus)
  const paymentStatus = normalizePaymentStatus(order?.paymentStatus, approvalStatus)

  return {
    _id: String(order?._id || ''),
    approvalStatus,
    paymentStatus,
    paymentMethod: typeof order?.paymentMethod === 'string' ? order.paymentMethod : '',
    paymentReference: typeof order?.paymentReference === 'string' ? order.paymentReference : '',
    handSize: String(order?.handSize || ''),
    region: String(order?.region || ''),
    country: String(order?.country || ''),
    color: String(order?.color || ''),
    subtotal: Number(order?.subtotal || 0),
    totalItems: Number(order?.totalItems || 0),
    items: Array.isArray(order?.items) ? order.items : [],
    adminNote: typeof order?.adminNote === 'string' ? order.adminNote : '',
    createdAt: String(order?.createdAt || ''),
    paidAt: typeof order?.paidAt === 'string' ? order.paidAt : ''
  }
}

const Payment: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(true)
  const [order, setOrder] = useState<OrderData | null>(null)
  const [catalog, setCatalog] = useState<CatalogOptions>({ paymentMethods: [] })
  const [paymentMethod, setPaymentMethod] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setIsAuthenticated(false)
      setLoading(false)
      return
    }

    if (!id) {
      setError('Missing order ID.')
      setLoading(false)
      return
    }

    void loadData(id)
  }, [id])

  const loadData = async (orderId: string) => {
    setLoading(true)
    try {
      const [orderRes, catalogRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/orders/my/${orderId}`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/api/orders/catalog`, { headers: authHeaders() })
      ])

      const orderData = normalizeOrderData(orderRes.data.data)
      setOrder(orderData)
      setCatalog({ paymentMethods: catalogRes.data.data?.paymentMethods || [] })
      if (orderData.paymentMethod) setPaymentMethod(orderData.paymentMethod)
      setError('')
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setIsAuthenticated(false)
        setSuccess('')
        setError('Session expired. Please sign in again.')
        return
      }
      setError(err.response?.data?.message || 'Failed to load payment details.')
    } finally {
      setLoading(false)
    }
  }

  const submitPayment = async () => {
    if (!id || !paymentMethod) return

    setSubmitting(true)
    setError('')
    setSuccess('')

    try {
      const response = await axios.patch(
        `${API_BASE_URL}/api/orders/${id}/pay`,
        { paymentMethod },
        { headers: authHeaders() }
      )

      setOrder(normalizeOrderData(response.data.data))
      setSuccess('Payment completed successfully.')
    } catch (err: any) {
      const statusCode = Number(err.response?.status || 0)
      if (statusCode === 401 || statusCode === 403) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        setIsAuthenticated(false)
        setSuccess('')
        setError('Session expired. Please sign in again.')
        return
      }
      setError(err.response?.data?.message || 'Failed to complete payment.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="payment-page">
        <div className="container">
          <div className="order-panel">
            <h1>Payment</h1>
            <p>Please sign in to continue with payment.</p>
            <div className="admin-toolbar-actions" style={{ marginTop: '14px' }}>
              <Link to="/login" className="btn btn-primary btn-sm">Login</Link>
              <Link to="/order" className="btn btn-secondary btn-sm">Back to Orders</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="payment-page">
        <div className="container">
          <div className="loading-container">
            <div className="loading"></div>
            <p>Loading payment page...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="payment-page">
        <div className="container">
          <div className="order-panel">
            <h1>Payment</h1>
            <p>{error || 'Order not found.'}</p>
            <Link to="/order" className="btn btn-secondary btn-sm">Back to Orders</Link>
          </div>
        </div>
      </div>
    )
  }

  const canPay = order.approvalStatus === 'approved' && order.paymentStatus !== 'completed'

  return (
    <div className="payment-page">
      <div className="container">
        <div className="order-header">
          <h1>Order Payment</h1>
          <p>Order ID: {order._id}</p>
        </div>

        {(error || success) && (
          <div className="admin-alerts">
            {error && <div className="admin-alert admin-alert-error">{error}</div>}
            {success && <div className="admin-alert admin-alert-success">{success}</div>}
          </div>
        )}

        <div className="order-grid">
          <div className="order-panel">
            <h2>Order Summary</h2>
            <div className="summary-row"><span>Created</span><span>{new Date(order.createdAt).toLocaleString()}</span></div>
            <div className="summary-row"><span>Hand Size</span><span>{order.handSize}</span></div>
            <div className="summary-row"><span>Region</span><span>{order.region}</span></div>
            <div className="summary-row"><span>Country</span><span>{order.country}</span></div>
            <div className="summary-row"><span>Color</span><span>{order.color}</span></div>
            <div className="summary-row"><span>Approval Status</span><span>{order.approvalStatus}</span></div>
            <div className="summary-row"><span>Payment Status</span><span>{order.paymentStatus}</span></div>
            {order.adminNote && <p className="order-note">Admin note: {order.adminNote}</p>}
            {order.paymentReference && <p className="order-note">Reference: {order.paymentReference}</p>}
            {order.paidAt && <p className="order-note">Paid at: {new Date(order.paidAt).toLocaleString()}</p>}
          </div>

          <div className="order-panel">
            <h2>Payment Method</h2>
            {!canPay ? (
              <div className="empty-state">
                {order.approvalStatus !== 'approved' ? (
                  <>
                    <h3>Admin approval pending</h3>
                    <p>You can pay after your order has been approved by admin.</p>
                  </>
                ) : (
                  <>
                    <h3>Payment already completed</h3>
                    <p>Your order payment has been successfully recorded.</p>
                  </>
                )}
                <Link to="/order" className="btn btn-secondary btn-sm">Back to Orders</Link>
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label htmlFor="paymentMethod">Select Payment Method</label>
                  <select
                    id="paymentMethod"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="">Select payment method</option>
                    {catalog.paymentMethods.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>

                <button
                  className="btn btn-primary btn-full"
                  onClick={() => void submitPayment()}
                  disabled={!paymentMethod || submitting}
                >
                  {submitting ? 'Processing Payment...' : 'Confirm Payment'}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="order-panel order-history-panel">
          <h2>Items</h2>
          <div className="orders-table">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Line Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr key={item._id || item.productId}>
                    <td>{item.name} ({item.productId})</td>
                    <td>{item.quantity}</td>
                    <td>${item.unitPrice.toLocaleString()}</td>
                    <td>${item.lineTotal.toLocaleString()}</td>
                  </tr>
                ))}
                <tr>
                  <td><strong>Total</strong></td>
                  <td><strong>{order.totalItems}</strong></td>
                  <td></td>
                  <td><strong>${order.subtotal.toLocaleString()}</strong></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Payment
