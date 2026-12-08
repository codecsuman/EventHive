import SectionFrame from './SectionFrame.jsx'

function initials(name) {
  return String(name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || '?'
}

export default function SponsorsSection({ section, muted }) {
  const items = section.content?.items ?? []

  return (
    <SectionFrame id="section-sponsors" title={section.title} muted={muted}>
      {items.length === 0 ? (
        <p className="text-sm text-stone-500">Sponsor details coming soon.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => {
            const card = (
              <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition group-hover:border-amber-300">
                {item.logo ? (
                  <img
                    src={item.logo}
                    alt={item.name || 'Sponsor logo'}
                    loading="lazy"
                    className="h-12 w-12 rounded-lg object-contain"
                  />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-stone-100 text-sm font-bold text-stone-600">
                    {initials(item.name)}
                  </span>
                )}
                <span className="font-medium text-stone-900">{item.name || 'Sponsor'}</span>
              </div>
            )

            if (!item.link) {
              return <div key={index}>{card}</div>
            }

            return (
              <a
                key={index}
                href={item.link}
                target="_blank"
                rel="noreferrer"
                className="group block"
              >
                {card}
              </a>
            )
          })}
        </div>
      )}
    </SectionFrame>
  )
}
