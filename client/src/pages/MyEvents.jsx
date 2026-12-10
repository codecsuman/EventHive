import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { useToast } from '../hooks/useToast.js'
import { EVENT_STATUSES, formatEventDate } from '../utils/eventForm.js'
import { publicEventUrl } from '../utils/publicEvent.js'

function ListSkeleton() {
  return (
    <div className="divide-y divide-stone-200/80">
      {[1, 2, 3].map((item) => (
        <div key={item} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="w-full space-y-2">
            <div className="h-4 w-1/2 animate-pulse rounded bg-stone-200/80" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-stone-200/80" />
          </div>
          <div className="h-9 w-40 animate-pulse rounded bg-stone-200/80" />
        </div>
      ))}
    </div>
  )
}

export default function MyEvents() {
  const toast = useToast()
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
  }, [debouncedSearch, status, page, reloadKey, toast])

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
      toast.success(`"${eventToDelete.name}" was deleted.`)
      setEventToDelete(null)
      if (events.length === 1 && page > 1) setPage(page - 1)
      setReloadKey((key) => key + 1)
    } catch (requestError) {
      const message = getApiError(requestError)
      setDeleteError(message)
      toast.error(message)
    } finally {
      setDeleting(false)
    }
  }

  const events = data.events ?? []
  const pagination = data.pagination
  const filtersActive = Boolean(debouncedSearch || status)

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="page-shell">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Event management</p>
            <h1 className="page-heading mt-1.5">My Events</h1>
            <p className="mt-2 max-w-2xl text-sm text-stone-600">
              Create, search, edit and delete your organization’s events.
            </p>
          </div>
          <Link to="/events/new" className="btn-primary">
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
              <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
            </svg>
            Create New Event
          </Link>
        </div>

        <div className="card mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative w-full sm:max-w-sm">
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-stone-400">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
                <path
                  fillRule="evenodd"
                  d="M9 3.5a5.5 5.5 0 1 0 3.31 9.9l3.14 3.15a.75.75 0 1 0 1.06-1.06l-3.14-3.14A5.5 5.5 0 0 0 9 3.5ZM5 9a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </span>
            <input
              type="search"
              value={search}
              onChange={handleSearchChange}
              placeholder="Search events by name…"
              aria-label="Search events by name"
              className="input pl-9"
            />
          </div>
          <select
            value={status}
            onChange={handleStatusChange}
            aria-label="Filter by status"
            className="input sm:w-48"
          >
            <option value="">All statuses</option>
            {EVENT_STATUSES.map((value) => (
              <option key={value} value={value}>{value.charAt(0).toUpperCase() + value.slice(1)}</option>
            ))}
          </select>
          {filtersActive && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setStatus('')
                setPage(1)
              }}
              className="btn-ghost sm:ml-auto"
            >
              Clear filters
            </button>
          )}
        </div>

        <section className="card overflow-hidden">
          {loading ? (
            <ListSkeleton />
          ) : error ? (
            <div className="p-8 text-center">
              <h2 className="text-lg font-semibold text-red-900">Could not load events</h2>
              <p className="mt-2 text-sm text-red-800">{error}</p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="btn-primary mt-5"
              >
                Try again
              </button>
            </div>
          ) : events.length === 0 ? (
            <div className="empty-state m-4 sm:m-6">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-6 w-6">
                  <path d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-2.25 5.5v7.75c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25V7.5h-13Z" />
                </svg>
              </span>
              <h2 className="mt-4 text-lg font-semibold">No events found</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-stone-600">
                {filtersActive
                  ? 'Try a different search or filter.'
                  : 'Create your first event to get started.'}
              </p>
              <Link to="/events/new" className="btn-primary mt-5">
                Create New Event
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-stone-200/80">
              {events.map((event) => (
                <div
                  key={event._id}
                  className="flex flex-col gap-4 p-4 transition duration-150 hover:bg-stone-50/70 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {event.logo ? (
                      <img
                        src={event.logo}
                        alt=""
                        className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 object-cover"
                      />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-sm font-bold text-amber-800">
                        {event.name?.charAt(0)?.toUpperCase() || 'E'}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/events/${event._id}`}
                          className="truncate font-semibold text-stone-900 transition hover:text-amber-700"
                        >
                          {event.name}
                        </Link>
                        <StatusBadge status={event.status} />
                      </div>
                      <p className="mt-1 text-sm text-stone-600">
                        {formatEventDate(event.date)} · {event.category} ·{' '}
                        {event.mode === 'online' ? 'Online' : event.venue || 'Offline'}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={`/events/${event._id}`} className="btn-secondary btn-sm">
                      View
                    </Link>
                    {(event.status === 'published' || event.status === 'closed') && publicEventUrl(event) && (
                      <a
                        href={publicEventUrl(event)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
                      >
                        View public page
                      </a>
                    )}
                    <Link to={`/events/${event._id}/edit`} className="btn-secondary btn-sm">
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setEventToDelete(event)
                      }}
                      className="btn-danger btn-sm"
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
                className="btn-secondary btn-sm"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={pagination.page >= pagination.pages}
                className="btn-secondary btn-sm"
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
        busyLabel="Deleting…"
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
