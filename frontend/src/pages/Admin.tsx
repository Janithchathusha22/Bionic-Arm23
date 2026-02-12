import React, { useState, useEffect } from 'react'
import axios from 'axios'

interface Product {
  _id: string
  productId: string
  name: string
  description: string
  price: number
  category: string
  stock: number
  mainImage: string
  isFeatured: boolean
}

interface User {
  _id: string
  username: string
  email: string
  role: string
  isActive: boolean
  createdAt: string
}

const Admin: React.FC = () => {
  const [activeTab, setActiveTab] = useState('products')
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [addingProduct, setAddingProduct] = useState(false)
  const [newProduct, setNewProduct] = useState({
    productId: '',
    name: '',
    description: '',
    price: 0,
    category: '',
    stock: 0,
    isFeatured: false,
    image: null as File | null
  })



  useEffect(() => {
    if (activeTab === 'products') {
      fetchProducts()
    } else if (activeTab === 'users') {
      fetchUsers()
    }
  }, [activeTab])

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('http://localhost:5000/api/products', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setProducts(response.data.data || [])
      }

    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get('http://localhost:5000/api/users', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setUsers(response.data.data || [])
      }
    } catch (error) {
      console.error('Error fetching users:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product)
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setNewProduct({...newProduct, image: file})
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAddProduct = async () => {
    // Client-side validation
    if (!newProduct.productId.trim()) {
      alert('Product ID is required')
      return
    }
    if (!newProduct.name.trim() || newProduct.name.length < 2) {
      alert('Product name must be at least 2 characters')
      return
    }
    if (!newProduct.category) {
      alert('Please select a category')
      return
    }
    if (newProduct.description.length < 10) {
      alert('Description must be at least 10 characters')
      return
    }
    if (newProduct.price <= 0) {
      alert('Price must be greater than 0')
      return
    }
    if (newProduct.stock < 0) {
      alert('Stock cannot be negative')
      return
    }

    try {
      const token = localStorage.getItem('token')
      const formData = new FormData()

      formData.append('productId', newProduct.productId.trim().toUpperCase())
      formData.append('name', newProduct.name.trim())
      formData.append('price', newProduct.price.toString())
      formData.append('stock', newProduct.stock.toString())
      formData.append('isFeatured', newProduct.isFeatured.toString())
      formData.append('description', newProduct.description.trim())
      formData.append('category', newProduct.category)
      formData.append('shortDescription', newProduct.description.substring(0, 100))

      if (newProduct.image) {
        formData.append('mainImage', newProduct.image)
      }

      const response = await axios.post('http://localhost:5000/api/products', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      })

      if (response.data.success) {
        setAddingProduct(false)
        setNewProduct({
          productId: '',
          name: '',
          description: '',
          price: 0,
          category: '',
          stock: 0,
          isFeatured: false,
          image: null
        })
        setImagePreview('')
        fetchProducts()
        alert('Product added successfully!')
      }
    } catch (error: any) {
      console.error('Error adding product:', error)
      const errorMessage = error.response?.data?.message || 'Failed to add product'
      alert(errorMessage)
    }
  }




  const handleSaveProduct = async () => {
    if (!editingProduct) return

    try {
      const token = localStorage.getItem('token')
      const response = await axios.put(`http://localhost:5000/api/products/${editingProduct._id}`, {
        name: editingProduct.name,
        price: editingProduct.price,
        stock: editingProduct.stock,
        isFeatured: editingProduct.isFeatured,
        description: editingProduct.description,
        category: editingProduct.category
      }, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.data.success) {
        setEditingProduct(null)
        fetchProducts()
        alert('Product updated successfully!')
      }
    } catch (error: any) {
      console.error('Error updating product:', error)
      alert(error.response?.data?.message || 'Failed to update product')
    }
  }


  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return

    try {
      const token = localStorage.getItem('token')
      await axios.delete(`http://localhost:5000/api/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      fetchProducts()
    } catch (error) {
      console.error('Error deleting product:', error)
    }
  }

  const handleResetPassword = async (userId: string) => {
    if (!confirm('Reset password to "user123"?')) return

    try {
      const token = localStorage.getItem('token')
      await axios.put(`http://localhost:5000/api/users/${userId}/reset-password`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      })

      alert('Password reset successfully')
    } catch (error) {
      console.error('Error resetting password:', error)
    }
  }

  if (loading) {
    return (
      <div className="admin-page">
        <div className="container">
          <div className="loading-container">
            <div className="loading"></div>
            <p>Loading admin panel...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div className="container">
        <div className="admin-header">
          <h1>Admin Dashboard</h1>
          <p>Manage your BionicArm store</p>
        </div>

        <div className="admin-tabs">
          <button
            className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            Products
          </button>
          <button
            className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            Users
          </button>
          <button
            className={`tab-btn ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            Analytics
          </button>
        </div>

        <div className="admin-content">
          {activeTab === 'products' && (
            <div className="products-management">
              <div className="section-header">
                <h2>Product Management</h2>
                <button className="btn btn-primary" onClick={() => setAddingProduct(true)}>Add New Product</button>
              </div>


              <div className="products-table">
                <table>
                  <thead>
                    <tr>
                      <th>Image</th>
                      <th>Product ID</th>
                      <th>Name</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Featured</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product._id}>
                        <td>
                          <img
                            src={`http://localhost:5000${product.mainImage}`}
                            alt={product.name}
                            className="product-thumb"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement
                              target.src = '/placeholder-product.jpg'
                            }}
                          />
                        </td>
                        <td>{product.productId}</td>
                        <td>{product.name}</td>
                        <td>${product.price.toLocaleString()}</td>
                        <td>{product.stock}</td>
                        <td>
                          <span className={`status ${product.isFeatured ? 'featured' : 'not-featured'}`}>
                            {product.isFeatured ? 'Yes' : 'No'}
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditProduct(product)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteProduct(product._id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="users-management">
              <div className="section-header">
                <h2>User Management</h2>
              </div>

              <div className="users-table">
                <table>
                  <thead>
                    <tr>
                      <th>Username</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user._id}>
                        <td>{user.username}</td>
                        <td>{user.email}</td>
                        <td>
                          <span className={`role ${user.role}`}>
                            {user.role}
                          </span>
                        </td>
                        <td>
                          <span className={`status ${user.isActive ? 'active' : 'inactive'}`}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleResetPassword(user._id)}
                          >
                            Reset Password
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="analytics-dashboard">
              <h2>Analytics Dashboard</h2>
              <div className="analytics-grid">
                <div className="analytics-card">
                  <h3>Total Products</h3>
                  <div className="metric">{products.length}</div>
                </div>
                <div className="analytics-card">
                  <h3>Total Users</h3>
                  <div className="metric">{users.length}</div>
                </div>
                <div className="analytics-card">
                  <h3>Active Users</h3>
                  <div className="metric">{users.filter(u => u.isActive).length}</div>
                </div>
                <div className="analytics-card">
                  <h3>Featured Products</h3>
                  <div className="metric">{products.filter(p => p.isFeatured).length}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Add Product Modal */}
        {addingProduct && (
          <div className="modal-overlay" onClick={() => setAddingProduct(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Add New Product</h3>
                <button
                  className="modal-close"
                  onClick={() => setAddingProduct(false)}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Product ID</label>
                  <input
                    type="text"
                    value={newProduct.productId}
                    onChange={(e) => setNewProduct({...newProduct, productId: e.target.value})}
                    placeholder="e.g., BA-007"
                  />
                </div>
                <div className="form-group">
                  <label>Product Name</label>
                  <input
                    type="text"
                    value={newProduct.name}
                    onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                    placeholder="Enter product name"
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Price ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newProduct.price}
                      onChange={(e) => setNewProduct({...newProduct, price: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={newProduct.stock}
                      onChange={(e) => setNewProduct({...newProduct, stock: parseInt(e.target.value) || 0})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Product Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  {imagePreview && (
                    <div style={{marginTop: '10px'}}>
                      <img
                        src={imagePreview}
                        alt="Preview"
                        style={{maxWidth: '200px', maxHeight: '200px', border: '1px solid #ddd', borderRadius: '8px'}}
                      />
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={newProduct.category}
                    onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                  >
                    <option value="">Select a category</option>
                    <option value="bionic-arm">Bionic Arm</option>
                    <option value="prosthetic-hand">Prosthetic Hand</option>
                    <option value="accessories">Accessories</option>
                    <option value="spare-parts">Spare Parts</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Description (min 10 characters)</label>
                  <textarea
                    rows={3}
                    value={newProduct.description}
                    onChange={(e) => setNewProduct({...newProduct, description: e.target.value})}
                    placeholder="Enter detailed product description (at least 10 characters)"
                    minLength={10}
                  />
                  {newProduct.description.length > 0 && newProduct.description.length < 10 && (
                    <small style={{color: '#dc3545'}}>Description must be at least 10 characters</small>
                  )}
                </div>

                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={newProduct.isFeatured}
                      onChange={(e) => setNewProduct({...newProduct, isFeatured: e.target.checked})}
                    />
                    <span>Featured Product</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setAddingProduct(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleAddProduct}
                >
                  Add Product
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Edit Product Modal */}
        {editingProduct && (

          <div className="modal-overlay" onClick={() => setEditingProduct(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Edit Product</h3>
                <button
                  className="modal-close"
                  onClick={() => setEditingProduct(null)}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Product Name</label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                    placeholder="Enter product name"
                  />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Price ($)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editingProduct.price}
                      onChange={(e) => setEditingProduct({...editingProduct, price: parseFloat(e.target.value) || 0})}
                    />
                  </div>
                  <div className="form-group">
                    <label>Stock</label>
                    <input
                      type="number"
                      min="0"
                      value={editingProduct.stock}
                      onChange={(e) => setEditingProduct({...editingProduct, stock: parseInt(e.target.value) || 0})}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={editingProduct.category}
                    onChange={(e) => setEditingProduct({...editingProduct, category: e.target.value})}
                  >
                    <option value="bionic-arm">Bionic Arm</option>
                    <option value="prosthetic-hand">Prosthetic Hand</option>
                    <option value="accessories">Accessories</option>
                    <option value="spare-parts">Spare Parts</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Description</label>
                  <textarea
                    rows={3}
                    value={editingProduct.description || ''}
                    onChange={(e) => setEditingProduct({...editingProduct, description: e.target.value})}
                    placeholder="Enter product description"
                  />
                </div>
                <div className="form-group">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={editingProduct.isFeatured}
                      onChange={(e) => setEditingProduct({...editingProduct, isFeatured: e.target.checked})}
                    />
                    <span>Featured Product</span>
                  </label>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-secondary"
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveProduct}
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

export default Admin
