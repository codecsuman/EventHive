import SectionFrame from './SectionFrame.jsx'

export default function FaqsSection({ section, muted }) {
  const items = section.content?.items ?? []

  return (
    <SectionFrame id="section-faqs" title={section.title} muted={muted}>
      {items.length === 0 ? (
        <p className="text-sm text-[color:var(--soft-text)]">FAQs coming soon.</p>
      ) : (
        <div className="mx-auto max-w-3xl space-y-3">
          {items.map((item, index) => (
            <details
              key={index}
              className="group rounded-xl border border-[color:var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm transition duration-200 hover:border-[color:var(--primary)] hover:shadow-md"
            >
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3 text-sm font-semibold text-[var(--page-text)]">
                <span>{item.question || 'Question'}</span>
                <span className="shrink-0 text-lg leading-none text-[color:var(--soft-text)] transition group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[color:var(--muted-text)]">
                {item.answer || 'Answer coming soon.'}
              </p>
            </details>
          ))}
        </div>
      )}
    </SectionFrame>
  )
}
