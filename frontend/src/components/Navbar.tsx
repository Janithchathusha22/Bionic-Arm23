import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

const Navbar: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const syncAuthState = () => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')

    if (token && userData) {
      try {
        setIsLoggedIn(true)
        const parsedUser = JSON.parse(userData)
        setUser(parsedUser)
        setIsAdmin(parsedUser.role === 'admin')
      } catch {
        setIsLoggedIn(false)
        setIsAdmin(false)
        setUser(null)
      }
      return
    }

    setIsLoggedIn(false)
    setIsAdmin(false)
    setUser(null)
  }

  useEffect(() => {
    syncAuthState()
  }, [location.pathname])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setIsLoggedIn(false)
    setIsAdmin(false)
    setUser(null)
    navigate('/')
  }

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  const isCurrentPath = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname === path || location.pathname.startsWith(`${path}/`)
  }

  const navLinkClass = (path: string) => `nav-link ${isCurrentPath(path) ? 'active' : ''}`

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          <span className="logo-icon">🤖</span>
          <span className="logo-text">BionicArm</span>
        </Link>

        <div className={`nav-menu ${isMenuOpen ? 'active' : ''}`}>
          <Link to="/" className={navLinkClass('/')} aria-current={isCurrentPath('/') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
            Home
          </Link>
          <Link to="/products" className={navLinkClass('/products')} aria-current={isCurrentPath('/products') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
            Products
          </Link>
          <Link to="/bionic-lab" className={navLinkClass('/bionic-lab')} aria-current={isCurrentPath('/bionic-lab') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
            Bionic Lab
          </Link>
          <Link to="/about" className={navLinkClass('/about')} aria-current={isCurrentPath('/about') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
            About
          </Link>
          <Link to="/contact" className={navLinkClass('/contact')} aria-current={isCurrentPath('/contact') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
            Contact
          </Link>

          {isLoggedIn ? (
            <>
              <Link to="/order" className={navLinkClass('/order')} aria-current={isCurrentPath('/order') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
                Orders
              </Link>
              <Link to="/cart" className={`${navLinkClass('/cart')} cart-link`} aria-current={isCurrentPath('/cart') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
                🛒 Cart
              </Link>
              {isAdmin && (
                <Link to="/admin" className={`${navLinkClass('/admin')} admin-link`} aria-current={isCurrentPath('/admin') ? 'page' : undefined} onClick={() => setIsMenuOpen(false)}>
                  Admin
                </Link>
              )}
              <div className="nav-dropdown">
                <button className="nav-link dropdown-toggle">
                  {user?.username || 'User'}
                  <span className="dropdown-arrow">▼</span>
                </button>
                <div className="dropdown-menu">
                  <Link to="/profile" className="dropdown-item" onClick={() => setIsMenuOpen(false)}>
                    Profile
                  </Link>
                  <button className="dropdown-item" onClick={handleLogout}>
                    Logout
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link" onClick={() => setIsMenuOpen(false)}>
                Login
              </Link>
              <Link to="/register" className="btn btn-primary nav-btn" onClick={() => setIsMenuOpen(false)}>
                Sign Up
              </Link>
            </>
          )}
        </div>

        <div className="nav-toggle" onClick={toggleMenu}>
          <span className="bar"></span>
          <span className="bar"></span>
          <span className="bar"></span>
        </div>
      </div>
    </nav>
  )
}

export default Navbar
