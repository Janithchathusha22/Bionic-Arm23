import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import heroVideo from '../assets/hero.section.mp4'

const API_BASE_URL = 'http://localhost:5000'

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
      const response = await axios.get(`${API_BASE_URL}/api/products/featured`)
      setFeaturedProducts(response.data.data || [])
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
        <video className="hero-video" autoPlay loop muted playsInline preload="metadata">
          <source src={heroVideo} type="video/mp4" />
        </video>
        <div className="hero-overlay" aria-hidden="true"></div>
        <div className="hero-grid-lines" aria-hidden="true"></div>
        <div className="hero-orb hero-orb-one" aria-hidden="true"></div>
        <div className="hero-orb hero-orb-two" aria-hidden="true"></div>

        <div className="container hero-shell">
          <div className="hero-content">
            <p className="hero-kicker">Next-Generation Prosthetics</p>
            <h1 className="hero-title">
              Move Naturally With a <span className="highlight">Bionic Arm</span>
            </h1>
            <p className="hero-subtitle">
              AI-assisted control, precision finger movement, and all-day comfort built for real life.
            </p>
            <div className="hero-buttons">
              <Link to="/products" className="btn btn-primary">
                Explore Products
              </Link>
              <Link to="/about" className="btn btn-secondary">
                Learn More
              </Link>
            </div>
            <div className="hero-trust">
              <span>24/7 Clinical Support</span>
              <span>Custom Fit Programs</span>
              <span>Global Delivery</span>
            </div>
          </div>

          <div className="hero-spotlight">
            <div className="hero-spotlight-heading"><span className="hero-live-indicator"></span><h3>Impact Snapshot</h3></div>
            <div className="hero-stats">
              <div className="hero-stat">
                <strong>98%</strong>
                <span>User Comfort Score</span>
              </div>
              <div className="hero-stat">
                <strong>12h</strong>
                <span>Average Daily Battery Life</span>
              </div>
              <div className="hero-stat">
                <strong>40+</strong>
                <span>Precision Grip Patterns</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="container">
          <div className="home-section-heading">
            <p className="section-kicker">Precision that feels natural</p>
            <h2 className="section-title">Designed around your life.</h2>
            <p>Every detail is shaped to help you move confidently, comfortably, and independently.</p>
          </div>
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
          <div className="home-section-heading products-heading">
            <p className="section-kicker">Build your solution</p>
            <h2 className="section-title">Featured technology.</h2>
            <p>Explore the components and bionic solutions selected for everyday performance.</p>
          </div>
          {loading ? (
            <div className="loading-container">
              <div className="loading"></div>
              <p>Loading featured products...</p>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {featuredProducts.map((product) => (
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
              {featuredProducts.length === 0 && (
                <div className="empty-state">
                  <h3>No featured products yet</h3>
                  <p>Add products from the admin dashboard to show them here.</p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta">
        <div className="container">
          <div className="cta-content">
            <p className="cta-kicker">Your next chapter starts here</p>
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
