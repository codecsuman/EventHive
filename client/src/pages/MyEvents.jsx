import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { EVENT_STATUSES, formatEventDate } from '../utils/eventForm.js'
import { publicEventUrl } from '../utils/publicEvent.js'

function ListSkeleton() {
  return (
    <div className="divide-y divide-stone-200">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded bg-stone-200" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-stone-200" />
          </div>
          <div className="h-9 w-40 animate-pulse rounded bg-stone-200" />
        </div>
      ))}
    </div>
  )
}

export default function MyEvents() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState({ events: [], pagination: null })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [eventToDelete, setEventToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    api.get('/events', {
      params: {
        search: debouncedSearch || undefined,
        status: status || undefined,
        page,
        limit: 10,
      },
    })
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
  }, [debouncedSearch, status, page, reloadKey])

  function handleSearchChange(event) {
    setSearch(event.target.value)
    setPage(1)
  }

  function handleStatusChange(event) {
    setStatus(event.target.value)
    setPage(1)
  }

  async function handleDelete() {
    if (!eventToDelete) return

    setDeleting(true)
    setDeleteError('')

    try {
      await api.delete(`/events/${eventToDelete._id}`)
      setEventToDelete(null)
      if (events.length === 1 && page > 1) setPage(page - 1)
      setReloadKey((key) => key + 1)
    } catch (requestError) {
      setDeleteError(getApiError(requestError))
    } finally {
      setDeleting(false)
    }
  }

  const events = data.events ?? []
  const pagination = data.pagination

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Event management</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">My Events</h1>
            <p className="mt-2 text-sm text-stone-600">Create, search, edit and delete your organization’s events.</p>
          </div>
          <Link
            to="/events/new"
            className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700"
          >
            Create New Event
          </Link>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            value={search}
            onChange={handleSearchChange}
            placeholder="Search events by name…"
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 sm:max-w-sm"
          />
          <select
            value={status}
            onChange={handleStatusChange}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200 sm:w-48"
          >
            <option value="">All statuses</option>
            {EVENT_STATUSES.map((value) => (
              <option key={value} value={value}>{value.charAt(0).toUpperCase() + value.slice(1)}</option>
            ))}
          </select>
        </div>

        <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {loading ? (
            <ListSkeleton />
          ) : error ? (
            <div className="p-6">
              <p className="text-sm text-red-800">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
              >
                Try again
              </button>
            </div>
          ) : events.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="text-lg font-semibold">No events found</h2>
              <p className="mt-2 text-sm text-stone-600">
                {debouncedSearch || status ? 'Try a different search or filter.' : 'Create your first event to get started.'}
              </p>
              <Link
                to="/events/new"
                className="mt-5 inline-flex rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
              >
                Create New Event
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-stone-200">
              {events.map((event) => (
                <div key={event._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/events/${event._id}`} className="truncate font-medium transition hover:text-amber-700">
                        {event.name}
                      </Link>
                      <StatusBadge status={event.status} />
                    </div>
                    <p className="mt-1 text-sm text-stone-600">
                      {formatEventDate(event.date)} · {event.category} · {event.mode === 'online' ? 'Online' : event.venue || 'Offline'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link
                      to={`/events/${event._id}`}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                    >
                      View
                    </Link>
                    {(event.status === 'published' || event.status === 'closed') && publicEventUrl(event) && (
                      <a
                        href={publicEventUrl(event)}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-emerald-200 px-3 py-1.5 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
                      >
                        View public page
                      </a>
                    )}
                    <Link
                      to={`/events/${event._id}/edit`}
                      className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                    >
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setEventToDelete(event)
                      }}
                      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {!loading && !error && pagination && pagination.pages > 1 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-600">
              Page {pagination.page} of {pagination.pages} · {pagination.total} events
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={pagination.page <= 1}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={pagination.page >= pagination.pages}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>

      <ConfirmDialog
        open={Boolean(eventToDelete)}
        title="Delete this event?"
        message={`“${eventToDelete?.name ?? ''}” and its registrations will be permanently deleted. This cannot be undone.`}
        busy={deleting}
        error={deleteError}
        onCancel={() => {
          if (!deleting) {
            setEventToDelete(null)
            setDeleteError('')
          }
        }}
        onConfirm={handleDelete}
      />
    </div>
  )
}
