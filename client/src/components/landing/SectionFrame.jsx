export default function SectionFrame({ id, title, muted = false, children }) {
  return (
    <section
      id={id}
      style={{ backgroundColor: muted ? 'var(--muted-bg)' : 'var(--page-bg)' }}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {title && (
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: 'var(--page-text)' }}>
            {title}
          </h2>
        )}
        <div className={title ? 'mt-5' : ''}>{children}</div>
      </div>
    </section>
  )
}
