import React from 'react'
import { Navigate } from 'react-router-dom'

interface AdminRouteProps {
  children: React.ReactElement
}

const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const token = localStorage.getItem('token')
  const userRaw = localStorage.getItem('user')

  if (!token || !userRaw) {
    return <Navigate to="/login" replace />
  }

  try {
    const user = JSON.parse(userRaw)

    if (user.role !== 'admin') {
      return <Navigate to="/" replace />
    }
  } catch {
    return <Navigate to="/login" replace />
  }

  return children
}

export default AdminRoute
