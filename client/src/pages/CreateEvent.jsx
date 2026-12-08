import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/axios.js'
import EventForm from '../components/EventForm.jsx'
import Navbar from '../components/Navbar.jsx'

export default function CreateEvent() {
  const navigate = useNavigate()

  async function handleSubmit(payload) {
    const { data } = await api.post('/events', payload)
    navigate(`/events/${data.event._id}`, { replace: true })
  }

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-amber-700">My Events</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">Create a new event</h1>
            <p className="mt-2 text-sm text-stone-600">Complete the four steps, then save it as a draft.</p>
          </div>
          <Link to="/events" className="text-sm font-medium text-stone-600 hover:text-stone-900">
            Back to my events
          </Link>
        </div>

        <EventForm mode="create" onSubmit={handleSubmit} />
      </main>
    </div>
  )
}
