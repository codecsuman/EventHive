export default function SectionFrame({ id, title, muted = false, children }) {
  return (
    <section
      id={id}
      style={{ backgroundColor: muted ? 'var(--muted-bg)' : 'var(--page-bg)' }}
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {title && (
          <>
            <div
              aria-hidden="true"
              className="mb-4 h-1 w-12 rounded-full"
              style={{ backgroundColor: 'var(--primary)' }}
            />
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: 'var(--page-text)' }}>
              {title}
            </h2>
          </>
        )}
        <div className={title ? 'mt-6' : ''}>{children}</div>
      </div>
    </section>
  )
}
