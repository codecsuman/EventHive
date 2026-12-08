import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function Navbar() {
  const { org, logout } = useAuth()
  const navigate = useNavigate()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link to="/dashboard" className="flex items-center gap-3">
          {org?.logo ? (
            <img
              src={org.logo}
              alt={`${org.name} logo`}
              className="h-9 w-9 rounded-lg border border-stone-200 object-cover"
            />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500 font-bold text-white">
              {org?.name?.charAt(0)?.toUpperCase() || 'E'}
            </span>
          )}
          <span className="font-semibold tracking-tight">EventHive</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="max-w-[10rem] truncate text-sm text-stone-600 sm:max-w-[16rem]">
            {org?.name}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </div>
    </header>
  )
}
