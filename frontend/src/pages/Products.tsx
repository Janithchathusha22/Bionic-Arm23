import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000'

interface Product {
  _id: string
  productId: string
  name: string
  shortDescription?: string
  description: string
  price: number
  originalPrice?: number
  mainImage: string
  category: string
  stock: number
  isFeatured: boolean
}

const Products: React.FC = () => {
  const navigate = useNavigate()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [cartSuccess, setCartSuccess] = useState('')
  const [cartError, setCartError] = useState('')
  const [addingProductId, setAddingProductId] = useState('')

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/products?limit=100&isActive=true`)
        setProducts(response.data.data || [])
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(products.map((product) => product.category)))],
    [products]
  )

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory
      const searchTarget = `${product.name} ${product.productId} ${product.shortDescription || ''} ${product.description}`
      const matchesSearch = searchTarget.toLowerCase().includes(searchTerm.toLowerCase())
      return matchesCategory && matchesSearch
    })
  }, [products, searchTerm, selectedCategory])

  const quickAddToCart = async (productId: string) => {
    const token = localStorage.getItem('token')

    if (!token) {
      setCartSuccess('')
      setCartError('Please login first to add products to cart.')
      navigate('/login')
      return
    }

    setAddingProductId(productId)
    setCartSuccess('')
    setCartError('')

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/cart/add`,
        { productId, quantity: 1 },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      if (response.data?.success) {
        setCartSuccess('Product added to cart. You can now submit order request.')
      } else {
        setCartError('Failed to add product to cart.')
      }
    } catch (err: any) {
      setCartError(err.response?.data?.message || 'Failed to add product to cart.')
    } finally {
      setAddingProductId('')
    }
  }

  return (
    <div className="products-page">
      <div className="container">
        <div className="products-page-header">
          <h1 className="page-title">All Products</h1>
          <p>Browse our bionic arm technology and accessories.</p>
        </div>

        <div className="products-filters">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products..."
          />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category === 'all' ? 'All Categories' : category}
              </option>
            ))}
          </select>
        </div>

        {(cartError || cartSuccess) && (
          <div className="admin-alerts" style={{ marginTop: '12px' }}>
            {cartError && <div className="admin-alert admin-alert-error">{cartError}</div>}
            {cartSuccess && <div className="admin-alert admin-alert-success">{cartSuccess}</div>}
          </div>
        )}

        {loading ? (
          <div className="loading-container">
            <div className="loading"></div>
            <p>Loading products...</p>
          </div>
        ) : (
          <>
            <div className="products-grid">
              {filteredProducts.map((product) => (
                <div key={product._id} className="product-card">
                  <div className="product-image">
                    <img
                      src={`${API_BASE_URL}${product.mainImage}`}
                      alt={product.name}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-product.svg'
                      }}
                    />
                    <div className="product-overlay">
                      <Link to={`/product/${product._id}`} className="btn btn-primary">
                        View Details
                      </Link>
                    </div>
                  </div>
                  <div className="product-info">
                    <h3 className="product-name">{product.name}</h3>
                    <p className="product-description">
                      {product.shortDescription || product.description}
                    </p>
                    <div className="product-price">
                      <span className="current-price">${product.price.toLocaleString()}</span>
                      {product.originalPrice && (
                        <span className="original-price">${product.originalPrice.toLocaleString()}</span>
                      )}
                    </div>
                    <div className="product-meta-row">
                      <span className="product-category">{product.category}</span>
                      <span className={product.stock > 0 ? 'in-stock' : 'out-of-stock'}>
                        {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <div className="table-actions" style={{ marginTop: '12px' }}>
                      <Link to={`/product/${product._id}`} className="btn btn-secondary btn-sm">
                        View
                      </Link>
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={product.stock === 0 || addingProductId === product._id}
                        onClick={() => void quickAddToCart(product._id)}
                      >
                        {addingProductId === product._id ? 'Adding...' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="empty-state">
                <h3>No products found</h3>
                <p>Try a different search or category.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default Products
