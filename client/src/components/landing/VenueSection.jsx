import SectionFrame from './SectionFrame.jsx'

export default function VenueSection({ section, muted }) {
  const address = section.content?.address?.trim()
  const notes = section.content?.notes?.trim()
  const mapLink = section.content?.mapLink?.trim()

  return (
    <SectionFrame id="section-venue" title={section.title} muted={muted}>
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          {address ? (
            <p className="whitespace-pre-line text-base font-medium text-stone-900">{address}</p>
          ) : (
            <p className="text-sm text-stone-500">Venue details coming soon.</p>
          )}
          {notes && (
            <p className="max-w-2xl whitespace-pre-line text-sm leading-6 text-stone-600">
              {notes}
            </p>
          )}
        </div>

        {mapLink && (
          <a
            href={mapLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-amber-400 hover:text-stone-950"
          >
            Open in maps →
          </a>
        )}
      </div>
    </SectionFrame>
  )
}
