import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import Navbar from '../components/Navbar.jsx'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatEventDate } from '../utils/eventForm.js'

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl bg-stone-50 p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-stone-800">{value || '—'}</dd>
    </div>
  )
}

export default function EventDetails() {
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
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link to="/events" className="text-sm font-medium text-stone-600 hover:text-stone-900">
            ← Back to my events
          </Link>
          {event && (
            <Link
              to={`/events/${event._id}/edit`}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Edit event
            </Link>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-2xl bg-stone-200" />
            <div className="h-64 animate-pulse rounded-2xl bg-stone-200" />
          </div>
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
          <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            {event.banner && (
              <img src={event.banner} alt="" className="h-48 w-full object-cover sm:h-64" />
            )}

            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-4">
                {event.logo && (
                  <img src={event.logo} alt="" className="h-14 w-14 rounded-xl border border-stone-200 object-cover" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{event.name}</h1>
                    <StatusBadge status={event.status} />
                  </div>
                  <p className="mt-1 text-sm text-stone-600">
                    {event.category} · {formatEventDate(event.date)} · {event.startTime}–{event.endTime}
                  </p>
                </div>
              </div>

              <p className="mt-5 whitespace-pre-line text-stone-700">{event.description}</p>

              <dl className="mt-8 grid gap-4 sm:grid-cols-2">
                <DetailItem label="Mode" value={event.mode === 'online' ? 'Online' : 'Offline'} />
                <DetailItem label={event.mode === 'online' ? 'Meeting link' : 'Venue'} value={event.mode === 'online' ? event.meetingLink : event.venue} />
                <DetailItem label="Organizer" value={event.organizer?.name} />
                <DetailItem label="Organizer email" value={event.organizer?.email} />
                <DetailItem label="Organizer phone" value={event.organizer?.phone} />
                <DetailItem label="Contact email" value={event.contact?.email} />
                <DetailItem label="Contact phone" value={event.contact?.phone} />
                <DetailItem label="Status" value={event.status} />
              </dl>

              <p className="mt-8 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                Event management tabs will be added in later phases.
              </p>
            </div>
          </article>
        )}
      </main>
    </div>
  )
}
