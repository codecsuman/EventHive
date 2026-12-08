import SectionFrame from './SectionFrame.jsx'

export default function ContactSection({ section, muted }) {
  const email = section.content?.email?.trim()
  const phone = section.content?.phone?.trim()
  const note = section.content?.note?.trim()

  return (
    <SectionFrame id="section-contact" title={section.title} muted={muted}>
      {!email && !phone && !note ? (
        <p className="text-sm text-stone-500">Contact details coming soon.</p>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {email && (
              <a
                href={`mailto:${email}`}
                className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-amber-300"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Email
                </span>
                <span className="mt-1 block break-all text-sm font-medium text-stone-900">
                  {email}
                </span>
              </a>
            )}
            {phone && (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition hover:border-amber-300"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
                  Phone
                </span>
                <span className="mt-1 block text-sm font-medium text-stone-900">{phone}</span>
              </a>
            )}
          </div>

          {note && (
            <p className="max-w-2xl whitespace-pre-line text-sm leading-6 text-stone-600">
              {note}
            </p>
          )}
        </div>
      )}
    </SectionFrame>
  )
}
