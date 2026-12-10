import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../hooks/useToast.js'

function navLinkClass({ isActive }) {
  return `rounded-xl px-3.5 py-2 text-sm font-medium transition duration-150 ease-soft ${
    isActive
      ? 'bg-stone-900 text-white shadow-sm'
      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
  }`
}

export default function Navbar() {
  const { org, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    toast.success('You have been logged out.')
    navigate('/login', { replace: true })
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/dashboard" className="group flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-black text-white shadow-sm transition duration-200 group-hover:scale-105">
              E
            </span>
            <span className="text-lg font-bold tracking-tight">EventHive</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Main">
            <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
            <NavLink to="/events" end className={navLinkClass}>My Events</NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {org?.logo ? (
              <img
                src={org.logo}
                alt=""
                className="h-8 w-8 rounded-lg border border-stone-200 object-cover"
              />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-stone-100 text-xs font-bold text-stone-600">
                {org?.name?.charAt(0)?.toUpperCase() || 'E'}
              </span>
            )}
            <span className="max-w-[10rem] truncate text-sm font-medium text-stone-700 sm:max-w-[16rem]">
              {org?.name}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="btn-secondary btn-sm"
          >
            {loggingOut && (
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
            )}
            {loggingOut ? 'Logging out…' : 'Logout'}
          </button>
        </div>
      </div>
    </header>
  )
}
