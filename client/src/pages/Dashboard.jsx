import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../hooks/useToast.js'
import { formatDateTime, formatEventDate } from '../utils/eventForm.js'

const STAT_STYLES = [
  { icon: 'calendar', wrap: 'bg-amber-100 text-amber-700' },
  { icon: 'activity', wrap: 'bg-emerald-100 text-emerald-700' },
  { icon: 'users', wrap: 'bg-sky-100 text-sky-700' },
]

const STAT_ICONS = {
  calendar: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-5 w-5">
      <path d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-2.25 5.5v7.75c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25V7.5h-13Z" />
    </svg>
  ),
  activity: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-5 w-5">
      <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm3.25 5.03a.75.75 0 0 1-.28 1.02l-4.2 2.44a.75.75 0 0 1-1.02-.27L5.9 7.96a.75.75 0 1 1 1.3-.75l1.2 2.1 3.56-2.07a.75.75 0 0 1 1.03.28Z" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-5 w-5">
      <path d="M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.5 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-7.5 1.5c-2.76 0-5 1.57-5 3.5V16a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2c0-1.93-2.24-3.5-5-3.5Zm7.5.5c-.55 0-1.07.07-1.55.19.94 1.03 1.55 2.35 1.55 3.81V17h3a1 1 0 0 0 1-1v-1.5c0-1.93-1.79-3.5-4-3.5Z" />
    </svg>
  ),
}

function StatCard({ label, value, hint, icon }) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">{value}</p>
        </div>
        <span className={`grid h-10 w-10 place-items-center rounded-xl ${icon.wrap}`}>
          {STAT_ICONS[icon.icon]}
        </span>
      </div>
      {hint && <p className="mt-2 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

function EventMiniList({ title, events, emptyText }) {
  return (
    <section className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="section-heading">{title}</h2>
        <span className="badge-neutral">{events.length}</span>
      </div>

      {events.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-5 text-center">
          <p className="text-sm font-medium text-stone-700">{emptyText}</p>
          <Link to="/events/new" className="mt-2 inline-block text-xs font-semibold text-amber-700 hover:underline">
            Create an event
          </Link>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-stone-200/80">
          {events.map((event) => (
            <li key={event._id}>
              <Link
                to={`/events/${event._id}`}
                className="group flex flex-wrap items-center justify-between gap-2 rounded-xl px-2 py-3 transition duration-150 hover:bg-stone-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-stone-900 transition group-hover:text-amber-700">
                    {event.name}
                  </span>
                  <span className="mt-0.5 block text-sm text-stone-600">
                    {formatEventDate(event.date)} · {event.category}
                  </span>
                </span>
                <StatusBadge status={event.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="skeleton h-28" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton h-72" />
        <div className="skeleton h-72" />
      </div>
      <div className="skeleton h-56" />
    </div>
  )
}

export default function Dashboard() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    api.get('/dashboard')
      .then(({ data: payload }) => {
        if (active) setData(payload)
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
  }, [reloadKey, toast])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="page-shell">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Organization dashboard</p>
            <h1 className="page-heading mt-1.5">Overview</h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">A quick view of your events and registrations.</p>
          </div>
          <Link to="/events/new" className="btn-primary">
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
              <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
            </svg>
            Create New Event
          </Link>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className="card border-red-200 bg-red-50/60 p-8 text-center">
            <h2 className="text-lg font-semibold text-red-900">Could not load the dashboard</h2>
            <p className="mt-2 text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="btn-primary mt-5"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Total Events" value={data.totalEvents} icon={STAT_STYLES[0]} />
              <StatCard
                label="Active Events"
                value={data.activeEvents}
                hint="Published and not in the past"
                icon={STAT_STYLES[1]}
              />
              <StatCard
                label="Total Registrations"
                value={data.totalRegistrations}
                icon={STAT_STYLES[2]}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <EventMiniList
                title="Upcoming Events"
                events={data.upcomingEvents}
                emptyText="No upcoming events yet."
              />
              <EventMiniList
                title="Past Events"
                events={data.pastEvents}
                emptyText="No past events yet."
              />
            </div>

            <section className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="section-heading">Recent Registrations</h2>
                <span className="badge-neutral">{data.recentRegistrations.length}</span>
              </div>

              {data.recentRegistrations.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-5 text-center">
                  <p className="text-sm font-medium text-stone-700">No registrations yet</p>
                  <p className="mt-1 text-xs text-stone-500">Share a published event to collect sign-ups.</p>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-stone-200/80">
                  {data.recentRegistrations.map((registration) => (
                    <li
                      key={registration._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-bold text-amber-800">
                          {(registration.eventName?.charAt(0) || 'E').toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-stone-900">{registration.eventName}</p>
                          <p className="mt-0.5 text-sm text-stone-600">
                            {registration.registrationId} · {registration.ticketCategory || 'General'}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-stone-500">{formatDateTime(registration.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
