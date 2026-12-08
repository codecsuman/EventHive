import SectionFrame from './SectionFrame.jsx'

export default function ScheduleSection({ section, muted }) {
  const items = section.content?.items ?? []

  return (
    <SectionFrame id="section-schedule" title={section.title} muted={muted}>
      {items.length === 0 ? (
        <p className="text-sm text-stone-500">Schedule coming soon.</p>
      ) : (
        <ol className="space-y-4">
          {items.map((item, index) => (
            <li
              key={index}
              className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:flex sm:gap-6"
            >
              <p className="shrink-0 text-sm font-semibold text-amber-700 sm:w-36">
                {item.time || 'Time TBD'}
              </p>
              <div className="mt-1 min-w-0 sm:mt-0">
                <h3 className="font-semibold text-stone-900">{item.title || 'Session'}</h3>
                {item.description && (
                  <p className="mt-1 whitespace-pre-line text-sm leading-6 text-stone-600">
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
