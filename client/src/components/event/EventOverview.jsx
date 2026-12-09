import { Link, useOutletContext } from 'react-router-dom'
import StatusBadge from '../StatusBadge.jsx'
import { formatEventDate } from '../../utils/eventForm.js'
import PublishPanel from './PublishPanel.jsx'

function StatBox({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  )
}

function DetailItem({ label, value }) {
  return (
    <div className="rounded-xl bg-stone-50 p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-stone-800">{value || '—'}</dd>
    </div>
  )
}

export default function EventOverview() {
  const { event } = useOutletContext()
  const categories = event.ticketCategories ?? []
  const totalSeats = categories.reduce((sum, category) => sum + (category.quantity ?? 0), 0)
  const totalSold = categories.reduce((sum, category) => sum + (category.sold ?? 0), 0)
  const activeCategories = categories.filter((category) => category.isActive).length
  const formFieldCount = event.formFields?.length ?? 0

  return (
    <div className="space-y-6">
      <PublishPanel />

      <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {event.banner ? (
          <img src={event.banner} alt="" className="h-44 w-full object-cover sm:h-60" />
        ) : (
          <div className="flex h-36 items-end bg-gradient-to-r from-stone-900 via-stone-700 to-amber-600 p-6 sm:h-48">
            <p className="text-sm font-medium text-white/90">Event banner not uploaded yet</p>
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-4">
            {event.logo ? (
              <img src={event.logo} alt="" className="h-14 w-14 rounded-xl border border-stone-200 object-cover" />
            ) : (
              <span className="grid h-14 w-14 place-items-center rounded-xl bg-amber-100 text-xl font-bold text-amber-700">
                {event.name?.charAt(0)?.toUpperCase() || 'E'}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-semibold tracking-tight">{event.name}</h2>
                <StatusBadge status={event.status} />
              </div>
              <p className="mt-1 text-sm text-stone-600">
                {event.category} · {formatEventDate(event.date)} · {event.startTime}–{event.endTime} ·{' '}
                {event.mode === 'online' ? 'Online' : event.venue || 'Offline'}
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatBox label="Ticket categories" value={categories.length} hint={`${activeCategories} active`} />
            <StatBox label="Total seats" value={totalSeats} />
            <StatBox label="Tickets sold" value={totalSold} />
            <StatBox label="Form fields" value={formFieldCount} hint="Including the defaults" />
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Description</h3>
            <p className="mt-2 whitespace-pre-line text-stone-700">{event.description}</p>
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <DetailItem label="Mode" value={event.mode === 'online' ? 'Online' : 'Offline'} />
            <DetailItem
              label={event.mode === 'online' ? 'Meeting link' : 'Venue'}
              value={event.mode === 'online' ? event.meetingLink : event.venue}
            />
            <DetailItem label="Organizer" value={event.organizer?.name} />
            <DetailItem label="Organizer email" value={event.organizer?.email} />
            <DetailItem label="Organizer phone" value={event.organizer?.phone} />
            <DetailItem label="Contact email" value={event.contact?.email} />
            <DetailItem label="Contact phone" value={event.contact?.phone} />
            <DetailItem label="Status" value={event.status} />
          </dl>
        </div>
      </article>

      <div className="grid gap-4 md:grid-cols-3">
        <Link
          to={`/events/${event._id}/tickets`}
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-amber-300 hover:shadow"
        >
          <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Tickets</p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight group-hover:text-amber-800">
            Manage capacity and categories
          </h3>
          <p className="mt-2 text-sm text-stone-600">
            {categories.length} categor{categories.length === 1 ? 'y' : 'ies'} · {totalSeats} total seats
          </p>
        </Link>

        <Link
          to={`/events/${event._id}/form`}
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-amber-300 hover:shadow"
        >
          <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Registration form</p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight group-hover:text-amber-800">
            Edit what attendees answer
          </h3>
          <p className="mt-2 text-sm text-stone-600">
            {formFieldCount} field{formFieldCount === 1 ? '' : 's'} configured
          </p>
        </Link>

        <Link
          to={`/events/${event._id}/participants`}
          className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:border-amber-300 hover:shadow"
        >
          <p className="text-sm font-medium uppercase tracking-wide text-amber-700">Participants</p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight group-hover:text-amber-800">
            View registrations and export
          </h3>
          <p className="mt-2 text-sm text-stone-600">
            {totalSold} registration{totalSold === 1 ? '' : 's'} · search, filter and CSV
          </p>
        </Link>
      </div>
    </div>
  )
}
