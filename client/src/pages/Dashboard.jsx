import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatDateTime, formatEventDate } from '../utils/eventForm.js'

function StatCard({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-stone-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

function EventMiniList({ title, events, emptyText }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>

      {events.length === 0 ? (
        <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">{emptyText}</p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-200">
          {events.map((event) => (
            <li key={event._id} className="py-3 first:pt-0 last:pb-0">
              <Link to={`/events/${event._id}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg transition hover:text-amber-700">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{event.name}</span>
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
          <div key={item} className="h-28 animate-pulse rounded-2xl bg-stone-200" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
        <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    </div>
  )
}

export default function Dashboard() {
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
        if (active) setError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Organization dashboard</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Overview</h1>
            <p className="mt-2 text-sm text-stone-600">A quick view of your events and registrations.</p>
          </div>
          <Link
            to="/events/new"
            className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700"
          >
            Create New Event
          </Link>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <p className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Total Events" value={data.totalEvents} />
              <StatCard
                label="Active Events"
                value={data.activeEvents}
                hint="Published and not in the past"
              />
              <StatCard label="Total Registrations" value={data.totalRegistrations} />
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

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold tracking-tight">Recent Registrations</h2>

              {data.recentRegistrations.length === 0 ? (
                <p className="mt-4 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">No registrations yet</p>
              ) : (
                <ul className="mt-4 divide-y divide-stone-200">
                  {data.recentRegistrations.map((registration) => (
                    <li key={registration._id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{registration.eventName}</p>
                        <p className="mt-0.5 text-sm text-stone-600">
                          {registration.registrationId} · {registration.ticketCategory || 'General'}
                        </p>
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
