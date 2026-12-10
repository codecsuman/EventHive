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
            <p className="whitespace-pre-line text-base font-medium text-[var(--page-text)]">{address}</p>
          ) : (
            <p className="text-sm text-[color:var(--soft-text)]">Venue details coming soon.</p>
          )}
          {notes && (
            <p className="max-w-2xl whitespace-pre-line text-sm leading-6 text-[color:var(--muted-text)]">
              {notes}
            </p>
          )}
        </div>

        {mapLink && (
          <a
            href={mapLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center rounded-lg border border-[color:var(--border-color)] bg-[var(--card-bg)] px-4 py-2 text-sm font-semibold text-[var(--page-text)] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[color:var(--primary)] hover:shadow-md"
          >
            Open in maps →
          </a>
        )}
      </div>
    </SectionFrame>
  )
}
