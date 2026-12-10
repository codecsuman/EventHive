import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { AuthLoadingScreen } from './ProtectedRoute.jsx'

export default function GuestRoute({ children }) {
  const { org, loading } = useAuth()

  if (loading) return <AuthLoadingScreen />

  if (org) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
