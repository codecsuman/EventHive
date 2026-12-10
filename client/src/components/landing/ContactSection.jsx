import SectionFrame from './SectionFrame.jsx'

export default function ContactSection({ section, muted }) {
  const email = section.content?.email?.trim()
  const phone = section.content?.phone?.trim()
  const note = section.content?.note?.trim()

  return (
    <SectionFrame id="section-contact" title={section.title} muted={muted}>
      {!email && !phone && !note ? (
        <p className="text-sm text-[color:var(--soft-text)]">Contact details coming soon.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {email && (
              <a
                href={`mailto:${email}`}
                className="rounded-xl border border-[color:var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[color:var(--primary)] hover:shadow-md"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-[color:var(--soft-text)]">
                  Email
                </span>
                <span className="mt-1 block break-all text-sm font-medium text-[var(--page-text)]">
                  {email}
                </span>
              </a>
            )}
            {phone && (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                className="rounded-xl border border-[color:var(--border-color)] bg-[var(--card-bg)] p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[color:var(--primary)] hover:shadow-md"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-[color:var(--soft-text)]">
                  Phone
                </span>
                <span className="mt-1 block text-sm font-medium text-[var(--page-text)]">{phone}</span>
              </a>
            )}
          </div>

          {note && (
            <p className="max-w-2xl whitespace-pre-line text-sm leading-6 text-[color:var(--muted-text)]">
              {note}
            </p>
          )}
        </div>
      )}
    </SectionFrame>
  )
}
