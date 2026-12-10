import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../hooks/useToast.js'
import { formatEventDate } from '../utils/eventForm.js'

function tabClass({ isActive }) {
  return `inline-flex shrink-0 items-center justify-center rounded-xl px-3.5 py-2 text-sm font-medium transition duration-150 ease-soft ${
    isActive
      ? 'bg-stone-900 text-white shadow-sm'
      : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
  }`
}

function ManagementSkeleton() {
  return (
    <div className="space-y-4">
      <div className="skeleton h-28" />
      <div className="skeleton h-12 rounded-xl" />
      <div className="skeleton h-72" />
    </div>
  )
}

export default function EventManagement() {
  const { id } = useParams()
  const toast = useToast()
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
        if (active) {
          const message = getApiError(requestError)
          setError(message)
          toast.error(message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, toast])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="page-shell">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-stone-900"
          >
            <span aria-hidden="true">←</span> Back to my events
          </Link>
          {event && (
            <Link to={`/events/${event._id}/edit`} className="btn-secondary btn-sm">
              Edit event details
            </Link>
          )}
        </div>

        {loading ? (
          <ManagementSkeleton />
        ) : error ? (
          <div className="card border-red-200 bg-red-50/60 p-8 text-center">
            <h1 className="text-lg font-semibold text-red-900">Could not load this event</h1>
            <p className="mt-2 text-sm text-red-800">{error}</p>
            <Link to="/events" className="btn-primary mt-5">
              Back to my events
            </Link>
          </div>
        ) : (
          <>
            <header className="card overflow-hidden">
              {event.banner && (
                <div className="relative h-28 overflow-hidden sm:h-36">
                  <img src={event.banner} alt="" className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 to-transparent" />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-4 p-5 sm:p-6">
                {event.logo ? (
                  <img
                    src={event.logo}
                    alt=""
                    className="-mt-10 h-16 w-16 rounded-2xl border-4 border-white object-cover shadow-md sm:-mt-12 sm:h-20 sm:w-20"
                  />
                ) : (
                  <span className="-mt-10 grid h-16 w-16 place-items-center rounded-2xl border-4 border-white bg-amber-100 text-2xl font-bold text-amber-800 shadow-md sm:-mt-12 sm:h-20 sm:w-20">
                    {event.name?.charAt(0)?.toUpperCase() || 'E'}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{event.name}</h1>
                    <StatusBadge status={event.status} />
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    {event.category} · {formatEventDate(event.date)} · {event.startTime}–{event.endTime} ·{' '}
                    {event.mode === 'online' ? 'Online' : event.venue || 'Offline'}
                  </p>
                </div>
              </div>
            </header>

            <nav
              aria-label="Event sections"
              className="card mt-6 flex gap-1 overflow-x-auto p-1.5"
            >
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
