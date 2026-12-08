import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function GuestRoute({ children }) {
  const { org, loading } = useAuth()

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-stone-50 px-6 text-stone-600">
        Loading your account…
      </main>
    )
  }

  if (org) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
