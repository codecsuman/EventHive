import { Link, useNavigate } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import EventForm from '../components/EventForm.jsx'
import Navbar from '../components/Navbar.jsx'
import { useToast } from '../hooks/useToast.js'

export default function CreateEvent() {
  const navigate = useNavigate()
  const toast = useToast()

  async function handleSubmit(payload) {
    try {
      const { data } = await api.post('/events', payload)
      toast.success('Event created and saved as a draft.')
      navigate(`/events/${data.event._id}`, { replace: true })
    } catch (error) {
      toast.error(getApiError(error))
      throw error
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">My Events</p>
            <h1 className="page-heading mt-1.5 text-2xl sm:text-3xl">Create a new event</h1>
            <p className="mt-2 text-sm text-stone-600">Complete the four steps, then save it as a draft.</p>
          </div>
          <Link to="/events" className="btn-ghost">
            ← Back to my events
          </Link>
        </div>

        <EventForm mode="create" onSubmit={handleSubmit} />
      </main>
    </div>
  )
}
