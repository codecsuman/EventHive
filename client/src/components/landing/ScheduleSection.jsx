import SectionFrame from './SectionFrame.jsx'

export default function ScheduleSection({ section, muted }) {
  const items = section.content?.items ?? []

  return (
    <SectionFrame id="section-schedule" title={section.title} muted={muted}>
      {items.length === 0 ? (
        <p className="text-sm text-[color:var(--soft-text)]">Schedule coming soon.</p>
      ) : (
        <ol className="space-y-4">
          {items.map((item, index) => (
            <li
              key={index}
              className="rounded-xl border border-[color:var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex sm:gap-6"
            >
              <p className="shrink-0 text-sm font-semibold text-[var(--primary)] sm:w-36">
                {item.time || 'Time TBD'}
              </p>
              <div className="mt-1 min-w-0 sm:mt-0">
                <h3 className="font-semibold text-[var(--page-text)]">{item.title || 'Session'}</h3>
                {item.description && (
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[color:var(--muted-text)]">
                    {item.description}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </SectionFrame>
  )
}
