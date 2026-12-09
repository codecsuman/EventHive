import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatEventDate } from '../utils/eventForm.js'

function tabClass({ isActive }) {
  return `rounded-t-lg border-b-2 px-3 py-2 text-sm font-medium transition sm:px-4 ${
    isActive
      ? 'border-amber-500 text-stone-900'
      : 'border-transparent text-stone-500 hover:text-stone-900'
  }`
}

function ManagementSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-24 animate-pulse rounded-2xl bg-stone-200" />
      <div className="h-10 w-2/3 animate-pulse rounded bg-stone-200" />
      <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
    </div>
  )
}

export default function EventManagement() {
  const { id } = useParams()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    api.get(`/events/${id}`)
      .then(({ data }) => {
        if (active) setEvent(data.event)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/events" className="text-sm font-medium text-stone-600 hover:text-stone-900">
            ← Back to my events
          </Link>
          {event && (
            <Link
              to={`/events/${event._id}/edit`}
              className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
            >
              Edit event details
            </Link>
          )}
        </div>

        {loading ? (
          <ManagementSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="text-sm text-red-800">{error}</p>
            <Link
              to="/events"
              className="mt-4 inline-flex rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Back to my events
            </Link>
          </div>
        ) : (
          <>
            <header className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center gap-4">
                {event.logo ? (
                  <img
                    src={event.logo}
                    alt=""
                    className="h-14 w-14 rounded-xl border border-stone-200 object-cover"
                  />
                ) : (
                  <span className="grid h-14 w-14 place-items-center rounded-xl bg-amber-100 text-xl font-bold text-amber-700">
                    {event.name?.charAt(0)?.toUpperCase() || 'E'}
                  </span>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight">{event.name}</h1>
                    <StatusBadge status={event.status} />
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    {event.category} · {formatEventDate(event.date)} · {event.startTime}–{event.endTime} ·{' '}
                    {event.mode === 'online' ? 'Online' : event.venue || 'Offline'}
                  </p>
                </div>
              </div>
            </header>

            <nav className="mt-6 flex flex-wrap gap-1 border-b border-stone-200">
              <NavLink to={`/events/${event._id}/overview`} className={tabClass}>
                Overview
              </NavLink>
              <NavLink to={`/events/${event._id}/tickets`} className={tabClass}>
                Tickets
              </NavLink>
              <NavLink to={`/events/${event._id}/form`} className={tabClass}>
                Registration Form
              </NavLink>
              <NavLink to={`/events/${event._id}/page`} className={tabClass}>
                Landing Page
              </NavLink>
              <NavLink to={`/events/${event._id}/participants`} className={tabClass}>
                Participants
              </NavLink>
            </nav>

            <div className="mt-6">
              <Outlet context={{ event, setEvent }} />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
