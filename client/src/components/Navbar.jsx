import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

function navLinkClass({ isActive }) {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
    isActive
      ? 'bg-stone-900 text-white'
      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
  }`
}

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
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-4">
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

          <nav className="flex items-center gap-1">
            <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
            <NavLink to="/events" end className={navLinkClass}>My Events</NavLink>
          </nav>
        </div>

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
