export default function SectionFrame({ id, title, muted = false, children }) {
  return (
    <section id={id} className={muted ? 'bg-stone-50' : 'bg-white'}>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {title && (
          <h2 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
            {title}
          </h2>
        )}
        <div className={title ? 'mt-5' : ''}>{children}</div>
      </div>
    </section>
  )
}
