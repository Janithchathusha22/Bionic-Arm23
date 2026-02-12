import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

interface Product {
  _id: string
  productId: string
  name: string
  shortDescription: string
  price: number
  originalPrice?: number
  mainImage: string
  isFeatured: boolean
  category: string
}

const Home: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFeaturedProducts()
  }, [])

  const fetchFeaturedProducts = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/products')
      const products = response.data.products || []
      const featured = products.filter((product: Product) => product.isFeatured)
      setFeaturedProducts(featured.slice(0, 6))
    } catch (error) {
      console.error('Error fetching products:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="home">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">
            Revolutionizing <span className="highlight">Prosthetics</span>
          </h1>
          <p className="hero-subtitle">
            Advanced bionic arms and prosthetic solutions for a better tomorrow.
            Experience the future of medical technology.
          </p>
          <div className="hero-buttons">
            <Link to="/products" className="btn btn-primary">
              Explore Products
            </Link>
            <Link to="/about" className="btn btn-secondary">
              Learn More
            </Link>
          </div>
        </div>
        <div className="hero-image">
          <div className="floating-shapes">
            <div className="shape shape-1"></div>
            <div className="shape shape-2"></div>
            <div className="shape shape-3"></div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <h2 className="section-title">Why Choose BionicArm?</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">⚡</div>
              <h3>Advanced Technology</h3>
              <p>Cutting-edge myoelectric sensors and AI-powered control systems</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🎯</div>
              <h3>Precision Control</h3>
              <p>Individual finger control and pressure-sensitive grip technology</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🔋</div>
              <h3>Long Battery Life</h3>
              <p>All-day performance with fast wireless charging capabilities</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🛡️</div>
              <h3>Durable Design</h3>
              <p>Water-resistant and impact-resistant construction for daily use</p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="featured-products">
        <div className="container">
          <h2 className="section-title">Featured Products</h2>
          {loading ? (
            <div className="loading-container">
              <div className="loading"></div>
              <p>Loading featured products...</p>
            </div>
          ) : (
            <div className="products-grid">
              {featuredProducts.map((product) => (
                <div key={product._id} className="product-card">
                  <div className="product-image">
                    <img
                      src={`http://localhost:5000${product.mainImage}`}
                      alt={product.name}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement
                        target.src = '/placeholder-product.jpg'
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
                    <p className="product-description">{product.shortDescription}</p>
                    <div className="product-price">
                      <span className="current-price">${product.price.toLocaleString()}</span>
                      {product.originalPrice && (
                        <span className="original-price">${product.originalPrice.toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to Transform Your Life?</h2>
            <p>Join thousands of people who have regained their independence with our bionic solutions.</p>
            <Link to="/register" className="btn btn-primary btn-large">
              Get Started Today
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Home
