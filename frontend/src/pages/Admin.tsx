import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'

type AdminTab = 'products' | 'users' | 'analytics'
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

const Admin: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('products')
  const [previewMode, setPreviewMode] = useState<PreviewMode>('admin')
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])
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

  const metrics = useMemo(() => {
    const activeProducts = products.filter((product) => product.isActive).length
    const featuredProducts = products.filter((product) => product.isFeatured).length
    const lowStockProducts = products.filter((product) => product.stock > 0 && product.stock < 5).length
    const outOfStockProducts = products.filter((product) => product.stock === 0).length
    const activeUsers = users.filter((user) => user.isActive).length
    const adminUsers = users.filter((user) => user.role === 'admin').length
    return { activeProducts, featuredProducts, lowStockProducts, outOfStockProducts, activeUsers, adminUsers }
  }, [products, users])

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
    if (activeTab === 'products') {
      void fetchProducts()
      return
    }
    if (activeTab === 'users') {
      void fetchUsers()
      return
    }
    void fetchAnalyticsData()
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

  const fetchAnalyticsData = async () => {
    setLoading(true)
    try {
      const [productsResponse, usersResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/products?limit=100&isActive=all`, { headers: authHeaders() }),
        axios.get(`${API_BASE_URL}/api/users`, { headers: authHeaders() })
      ])
      setProducts(productsResponse.data.data || [])
      setUsers(usersResponse.data.data || [])
      setError('')
    } catch {
      setError('Failed to load analytics data.')
    } finally {
      setLoading(false)
    }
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
    <div className="admin-page">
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
            <button className="btn btn-primary btn-sm" onClick={() => void fetchProducts()}>Refresh Products</button>
          </div>
        </div>

        <p className="preview-hint">{previewMode === 'admin' ? 'Admin Preview: full editing enabled.' : 'User Preview: read-only mode. Editing buttons are disabled.'}</p>

        <div className="admin-summary-grid">
          <div className="admin-summary-card"><p className="admin-summary-title">Total Products</p><p className="admin-summary-value">{products.length}</p><p className="admin-summary-meta">{metrics.activeProducts} active</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Stock Alerts</p><p className="admin-summary-value">{metrics.lowStockProducts + metrics.outOfStockProducts}</p><p className="admin-summary-meta">{metrics.outOfStockProducts} out of stock</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Featured Products</p><p className="admin-summary-value">{metrics.featuredProducts}</p><p className="admin-summary-meta">Highlighted on home page</p></div>
          <div className="admin-summary-card"><p className="admin-summary-title">Users</p><p className="admin-summary-value">{users.length}</p><p className="admin-summary-meta">{metrics.activeUsers} active, {metrics.adminUsers} admins</p></div>
        </div>

        <div className="admin-tabs">
          <button className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>Products</button>
          <button className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>
          <button className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`} onClick={() => setActiveTab('analytics')}>Analytics</button>
        </div>

        <div className="admin-content">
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

          {activeTab === 'analytics' && (
            <div className="analytics-dashboard">
              <h2>Analytics Dashboard</h2>
              <div className="analytics-grid">
                <div className="analytics-card"><h3>Total Products</h3><div className="metric">{products.length}</div></div>
                <div className="analytics-card"><h3>Active Products</h3><div className="metric">{metrics.activeProducts}</div></div>
                <div className="analytics-card"><h3>Featured Products</h3><div className="metric">{metrics.featuredProducts}</div></div>
                <div className="analytics-card"><h3>Stock Alerts</h3><div className="metric">{metrics.lowStockProducts + metrics.outOfStockProducts}</div></div>
                <div className="analytics-card"><h3>Total Users</h3><div className="metric">{users.length}</div></div>
                <div className="analytics-card"><h3>Active Users</h3><div className="metric">{metrics.activeUsers}</div></div>
              </div>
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
