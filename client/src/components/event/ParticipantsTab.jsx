import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api, getApiError } from '../../api/axios.js'
import { formatDateTime } from '../../utils/eventForm.js'

const STATE_LABELS = {
  open: 'Registration open',
  not_started: 'Registration not started',
  ended: 'Registration ended',
  closed: 'Registration closed',
  sold_out: 'Sold out',
}

function StatBox({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

function answerText(value) {
  if (value === undefined || value === null || value === '') return '—'
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—'
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

function detailFields(participant) {
  const seen = new Set()
  const fields = []

  for (const field of participant.fieldSnapshot ?? []) {
    if (seen.has(field.key) || ['full_name', 'email', 'phone'].includes(field.key)) continue
    seen.add(field.key)
    fields.push({ key: field.key, label: field.label || field.key })
  }

  for (const key of Object.keys(participant.answers ?? {})) {
    if (seen.has(key) || ['full_name', 'email', 'phone'].includes(key)) continue
    seen.add(key)
    fields.push({ key, label: key })
  }

  return fields.map((field) => ({
    ...field,
    value: answerText(participant.answers?.[field.key]),
  }))
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-stone-200">
      {[1, 2, 3, 4].map((item) => (
        <div key={item} className="flex items-center gap-3 p-4">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-stone-200" />
          <div className="w-full space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-stone-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-stone-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

function StatsSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-24 animate-pulse rounded-xl bg-stone-200" />
      ))}
    </div>
  )
}

async function exportErrorMessage(error) {
  const data = error.response?.data
  if (data instanceof Blob) {
    try {
      const text = await data.text()
      const parsed = JSON.parse(text)
      if (parsed?.error) return parsed.error
    } catch {
      // Fall through to the generic message.
    }
  }
  return getApiError(error)
}

export default function ParticipantsTab() {
  const { event } = useOutletContext()

  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')

  const [participants, setParticipants] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [category, setCategory] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)

  const [reloadKey, setReloadKey] = useState(0)
  const [expandedId, setExpandedId] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  const categoryOptions = useMemo(() => {
    const source = stats?.categories ?? (event.ticketCategories ?? []).map((item) => ({
      id: item._id,
      name: item.name,
    }))
    return source.map((item) => ({ id: String(item.id), name: item.name }))
  }, [stats, event.ticketCategories])

  const filtersActive = Boolean(debouncedSearch || category || from || to)
  const queryParams = useMemo(() => ({
    search: debouncedSearch || undefined,
    ticketCategoryId: category || undefined,
    from: from || undefined,
    to: to || undefined,
  }), [debouncedSearch, category, from, to])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, category, from, to])

  useEffect(() => {
    let active = true
    setStatsLoading(true)
    setStatsError('')

    api.get(`/events/${event._id}/stats`)
      .then(({ data }) => {
        if (active) setStats(data)
      })
      .catch((requestError) => {
        if (active) setStatsError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setStatsLoading(false)
      })

    return () => {
      active = false
    }
  }, [event._id, reloadKey])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')

    api.get(`/events/${event._id}/participants`, {
      params: { ...queryParams, page, limit: 20 },
    })
      .then(({ data }) => {
        if (!active) return
        setParticipants(data.participants ?? [])
        setPagination(data.pagination ?? null)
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
  }, [event._id, queryParams, page, reloadKey])

  function resetFilters() {
    setSearch('')
    setCategory('')
    setFrom('')
    setTo('')
    setPage(1)
  }

  async function exportCsv() {
    setExporting(true)
    setExportError('')

    try {
      const response = await api.get(`/events/${event._id}/participants/export`, {
        params: queryParams,
        responseType: 'blob',
      })

      const disposition = response.headers['content-disposition'] ?? ''
      const filenameMatch = /filename="?([^";]+)"?/i.exec(disposition)
      const filename = filenameMatch?.[1]
        || `${event.slug || 'event'}-participants.csv`
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (requestError) {
      setExportError(await exportErrorMessage(requestError))
    } finally {
      setExporting(false)
    }
  }

  const categories = stats?.categories ?? []

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Registrations</h2>
            <p className="mt-1 text-sm text-stone-600">
              Live totals, ticket availability and participant details for this event.
            </p>
          </div>
          {stats && (
            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
              {STATE_LABELS[stats.state] ?? stats.state}
            </span>
          )}
        </div>

        {statsLoading ? (
          <div className="mt-5"><StatsSkeleton /></div>
        ) : statsError ? (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {statsError}
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="ml-3 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        ) : stats ? (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <StatBox label="Total registrations" value={stats.totalRegistrations} />
              <StatBox
                label="Seats remaining"
                value={stats.seatsRemaining}
                hint={`${stats.totalSeats} seat${stats.totalSeats === 1 ? '' : 's'} across active tickets`}
              />
              <StatBox
                label="Registration limit"
                value={stats.maxRegistrations ?? 'No event-wide limit'}
                hint={stats.maxRegistrations ? 'Maximum registrations for this event' : 'Limited by ticket seats'}
              />
            </div>

            {categories.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Registrations per ticket category
                </h3>
                <div className="mt-3 space-y-3">
                  {categories.map((item) => {
                    const percent = item.quantity > 0
                      ? Math.min(100, Math.round((item.sold / item.quantity) * 100))
                      : 0
                    return (
                      <div key={item.id}>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="font-medium text-stone-800">
                            {item.name}
                            {!item.isActive && (
                              <span className="ml-2 text-xs font-normal text-stone-500">(inactive)</span>
                            )}
                          </span>
                          <span className="text-stone-600">
                            {item.sold} of {item.quantity} · {item.remaining} left
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-stone-100">
                          <div
                            className="h-full rounded-full bg-amber-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 p-5 sm:p-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Participants</h2>
            <p className="mt-1 text-sm text-stone-600">
              Search, filter and open each participant’s full answers.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={exporting || loading || participants.length === 0}
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        </div>

        <div className="border-b border-stone-200 bg-stone-50 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            <label className="block lg:col-span-2">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Search
              </span>
              <input
                type="search"
                value={search}
                onChange={(changeEvent) => setSearch(changeEvent.target.value)}
                placeholder="Name, email or phone…"
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Ticket category
              </span>
              <select
                value={category}
                onChange={(changeEvent) => setCategory(changeEvent.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              >
                <option value="">All categories</option>
                {categoryOptions.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Registered from
              </span>
              <input
                type="date"
                value={from}
                onChange={(changeEvent) => setFrom(changeEvent.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              />
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Registered to
              </span>
              <input
                type="date"
                value={to}
                onChange={(changeEvent) => setTo(changeEvent.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-stone-500">
              {pagination ? `${pagination.total} participant${pagination.total === 1 ? '' : 's'} match` : ' '}
            </p>
            {filtersActive && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
              >
                Clear filters
              </button>
            )}
          </div>

          {exportError && (
            <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {exportError}
            </p>
          )}
        </div>

        {loading ? (
          <ListSkeleton />
        ) : error ? (
          <div className="p-6">
            <p className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="mt-3 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Try again
            </button>
          </div>
        ) : participants.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="text-lg font-semibold">
              {filtersActive ? 'No participants match these filters' : 'No participants yet'}
            </h3>
            <p className="mt-2 text-sm text-stone-600">
              {filtersActive
                ? 'Try a different search, ticket category or date range.'
                : 'Share the public event page to start collecting registrations.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-200">
            {participants.map((participant) => {
              const expanded = expandedId === participant._id
              const fields = detailFields(participant)

              return (
                <article key={participant._id}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : participant._id)}
                    aria-expanded={expanded}
                    className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-stone-50 sm:items-center sm:p-5"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-amber-100 text-sm font-bold text-amber-800">
                      {participant.fullName?.charAt(0)?.toUpperCase() || '?'}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium text-stone-900">{participant.fullName}</span>
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
                          {participant.ticketCategoryName}
                        </span>
                      </span>
                      <span className="mt-1 block truncate text-sm text-stone-600">
                        {participant.email}
                        {participant.phone ? ` · ${participant.phone}` : ''}
                      </span>
                    </span>

                    <span className="hidden shrink-0 text-right text-xs text-stone-500 sm:block">
                      {formatDateTime(participant.createdAt)}
                      <span className="mt-0.5 block font-mono">{participant.registrationId}</span>
                    </span>

                    <span className="mt-1 shrink-0 text-stone-400" aria-hidden="true">
                      {expanded ? '▲' : '▼'}
                    </span>
                  </button>

                  {expanded && (
                    <div className="border-t border-stone-100 bg-stone-50 p-4 sm:p-5">
                      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Registration ID</dt>
                          <dd className="mt-0.5 break-all font-mono text-sm text-stone-800">{participant.registrationId}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Registered at</dt>
                          <dd className="mt-0.5 text-sm text-stone-800">{formatDateTime(participant.createdAt)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Confirmation email</dt>
                          <dd className="mt-0.5 text-sm capitalize text-stone-800">{participant.emailStatus || 'pending'}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Full name</dt>
                          <dd className="mt-0.5 text-sm text-stone-800">{participant.fullName}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Email</dt>
                          <dd className="mt-0.5 break-all text-sm text-stone-800">{participant.email}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Phone</dt>
                          <dd className="mt-0.5 text-sm text-stone-800">{participant.phone || '—'}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Ticket category</dt>
                          <dd className="mt-0.5 text-sm text-stone-800">{participant.ticketCategoryName}</dd>
                        </div>
                      </dl>

                      <div className="mt-4">
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                          Registration answers
                        </h3>
                        {fields.length === 0 ? (
                          <p className="mt-2 text-sm text-stone-600">No extra answers were collected.</p>
                        ) : (
                          <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                            {fields.map((field) => (
                              <div key={field.key} className="rounded-lg border border-stone-200 bg-white p-3">
                                <dt className="text-xs font-medium text-stone-500">{field.label}</dt>
                                <dd className="mt-0.5 whitespace-pre-line break-words text-sm text-stone-800">{field.value}</dd>
                              </div>
                            ))}
                          </dl>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}

        {!loading && !error && pagination && pagination.pages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 p-4">
            <p className="text-sm text-stone-600">
              Page {pagination.page} of {pagination.pages} · {pagination.total} participants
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
      </section>
    </div>
  )
}
