import SectionFrame from './SectionFrame.jsx'

function initials(name) {
  const letters = String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  return letters || '?'
}

export default function SpeakersSection({ section, muted }) {
  const items = section.content?.items ?? []

  return (
    <SectionFrame id="section-speakers" title={section.title} muted={muted}>
      {items.length === 0 ? (
        <p className="text-sm text-stone-500">Speaker announcements coming soon.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <article
              key={index}
              className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                {item.photo ? (
                  <img
                    src={item.photo}
                    alt={item.name || 'Speaker'}
                    loading="lazy"
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-amber-100 text-lg font-bold text-amber-700">
                    {initials(item.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-stone-900">{item.name || 'Speaker'}</h3>
                  {item.role && <p className="text-sm text-stone-500">{item.role}</p>}
                </div>
              </div>

              {item.bio && (
                <p className="mt-4 whitespace-pre-line text-sm leading-6 text-stone-600">
                  {item.bio}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}
