import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export function AuthLoadingScreen() {
  return (
    <main className="grid min-h-screen place-items-center px-6">
      <div className="flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white px-5 py-4 shadow-card">
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent"
        />
        <span className="text-sm font-medium text-stone-600">Loading your account…</span>
      </div>
    </main>
  )
}

export default function ProtectedRoute({ children }) {
  const { org, loading } = useAuth()
  const location = useLocation()

  if (loading) return <AuthLoadingScreen />

  if (!org) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}
