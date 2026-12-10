import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import EventForm from '../components/EventForm.jsx'
import Navbar from '../components/Navbar.jsx'
import { useToast } from '../hooks/useToast.js'

export default function EditEvent() {
  const { id } = useParams()
  const navigate = useNavigate()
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

  async function handleSubmit(payload) {
    try {
      const { data } = await api.put(`/events/${id}`, payload)
      toast.success('Event details updated.')
      navigate(`/events/${data.event._id}`, { replace: true })
    } catch (requestError) {
      toast.error(getApiError(requestError))
      throw requestError
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">My Events</p>
            <h1 className="page-heading mt-1.5 text-2xl sm:text-3xl">Edit event</h1>
            <p className="mt-2 text-sm text-stone-600">Update the details and save your changes.</p>
          </div>
          <Link to={`/events/${id}`} className="btn-ghost">
            ← Back to event
          </Link>
        </div>

        {loading ? (
          <div className="skeleton h-96" />
        ) : error ? (
          <div className="card border-red-200 bg-red-50/60 p-8 text-center">
            <h2 className="text-lg font-semibold text-red-900">Could not load this event</h2>
            <p className="mt-2 text-sm text-red-800">{error}</p>
            <Link to="/events" className="btn-primary mt-5">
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
