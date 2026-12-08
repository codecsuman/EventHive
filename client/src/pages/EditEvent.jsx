import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import EventForm from '../components/EventForm.jsx'
import Navbar from '../components/Navbar.jsx'

export default function EditEvent() {
  const { id } = useParams()
  const navigate = useNavigate()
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

  async function handleSubmit(payload) {
    const { data } = await api.put(`/events/${id}`, payload)
    navigate(`/events/${data.event._id}`, { replace: true })
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-amber-700">My Events</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Edit event</h1>
            <p className="mt-2 text-sm text-stone-600">Update the details and save your changes.</p>
          </div>
          <Link to={`/events/${id}`} className="text-sm font-medium text-stone-600 hover:text-stone-900">
            Back to event
          </Link>
        </div>

        {loading ? (
          <div className="h-96 animate-pulse rounded-2xl bg-stone-200" />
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
          <EventForm mode="edit" initialData={event} onSubmit={handleSubmit} />
        )}
      </main>
    </div>
  )
}
