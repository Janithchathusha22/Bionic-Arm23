import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import AdminRoute from './components/AdminRoute'
import ChatbotWidget from './components/ChatbotWidget'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Cart from './pages/Cart'
import Admin from './pages/Admin'
import Profile from './pages/Profile'
import ProductDetails from './pages/ProductDetails'
import Products from './pages/Products'
import About from './pages/About'
import Contact from './pages/Contact'
import Order from './pages/Order'
import Payment from './pages/Payment'
import BionicLab from './pages/BionicLab'
import './App.css'

function App() {
  return (
    <Router>
      <div className="App">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/bionic-lab" element={<BionicLab />} />
            <Route path="/order" element={<Order />} />
            <Route path="/payment/:id" element={<Payment />} />
            <Route path="/products" element={<Products />} />
            <Route
              path="/admin"
              element={(
                <AdminRoute>
                  <Admin />
                </AdminRoute>
              )}
            />
            <Route path="/profile" element={<Profile />} />
            <Route path="/product/:id" element={<ProductDetails />} />
          </Routes>
        </main>
        <ChatbotWidget />
      </div>
    </Router>
  )
}

export default App
