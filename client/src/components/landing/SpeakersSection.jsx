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
        <p className="text-sm text-[color:var(--soft-text)]">Speaker announcements coming soon.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <article
              key={index}
              className="rounded-xl border border-[color:var(--border-color)] bg-[var(--card-bg)] p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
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
                  <span
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-full text-lg font-bold"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--primary) 16%, transparent)',
                      color: 'var(--primary)',
                    }}
                  >
                    {initials(item.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-[var(--page-text)]">{item.name || 'Speaker'}</h3>
                  {item.role && <p className="text-sm text-[color:var(--soft-text)]">{item.role}</p>}
                </div>
              </div>

              {item.bio && (
                <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[color:var(--muted-text)]">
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
