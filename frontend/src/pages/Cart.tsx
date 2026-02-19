import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'

interface CartItem {
  _id: string
  product: {
    _id: string
    name: string
    price: number
    mainImage: string
    productId: string
  }
  quantity: number
}

const Cart: React.FC = () => {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string>('')
  const navigate = useNavigate()

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return

      const response = await axios.get('http://localhost:5000/api/cart', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setCartItems(response.data.data.items || [])
      }
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = async (productId: string, quantity: number) => {
    if (quantity < 1) return

    setUpdating(productId)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.put(`http://localhost:5000/api/cart/update/${productId}`, {
        quantity
      }, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setCartItems(response.data.data.items || [])
      }
    } catch (error) {
      console.error('Error updating cart:', error)
    } finally {
      setUpdating('')
    }
  }

  const removeFromCart = async (productId: string) => {
    setUpdating(productId)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.delete(`http://localhost:5000/api/cart/remove/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setCartItems(response.data.data.items || [])
      }
    } catch (error) {
      console.error('Error removing from cart:', error)
    } finally {
      setUpdating('')
    }
  }

  const getTotalPrice = () => {
    return cartItems.reduce((total, item) => total + (item.product.price * item.quantity), 0)
  }

  const getTotalItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0)
  }

  if (loading) {
    return (
      <div className="cart-page">
        <div className="container">
          <div className="loading-container">
            <div className="loading"></div>
            <p>Loading your cart...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <div className="container">
        <h1 className="page-title">Shopping Cart</h1>

        {cartItems.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">🛒</div>
            <h2>Your cart is empty</h2>
            <p>Add some products to get started!</p>
            <a href="/" className="btn btn-primary">Continue Shopping</a>
          </div>
        ) : (
          <div className="cart-content">
            <div className="cart-items">
              {cartItems.map((item) => (
                <div key={item._id} className="cart-item">
                  <div className="item-image">
                    <img
                      src={`http://localhost:5000${item.product.mainImage}`}
                      alt={item.product.name}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-product.svg'
                      }}
                    />
                  </div>
                  <div className="item-details">
                    <h3 className="item-name">{item.product.name}</h3>
                    <p className="item-id">ID: {item.product.productId}</p>
                    <p className="item-price">${item.product.price.toLocaleString()}</p>
                  </div>
                  <div className="item-quantity">
                    <button
                      className="quantity-btn"
                      onClick={() => updateQuantity(item.product._id, item.quantity - 1)}
                      disabled={updating === item.product._id}
                    >
                      -
                    </button>
                    <span className="quantity-value">{item.quantity}</span>
                    <button
                      className="quantity-btn"
                      onClick={() => updateQuantity(item.product._id, item.quantity + 1)}
                      disabled={updating === item.product._id}
                    >
                      +
                    </button>
                  </div>
                  <div className="item-total">
                    <p>${(item.product.price * item.quantity).toLocaleString()}</p>
                  </div>
                  <div className="item-actions">
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => removeFromCart(item.product._id)}
                      disabled={updating === item.product._id}
                    >
                      {updating === item.product._id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-summary">
              <div className="summary-card">
                <h3>Order Summary</h3>
                <div className="summary-row">
                  <span>Items ({getTotalItems()}):</span>
                  <span>${getTotalPrice().toLocaleString()}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping:</span>
                  <span>Free</span>
                </div>
                <div className="summary-row total-row">
                  <span>Total:</span>
                  <span>${getTotalPrice().toLocaleString()}</span>
                </div>
                <button
                  className="btn btn-primary btn-full"
                  onClick={() => navigate('/order')}
                >
                  Proceed to Checkout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Cart
