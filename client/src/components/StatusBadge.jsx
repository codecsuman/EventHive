const STATUS_STYLES = {
  draft: {
    className: 'badge-neutral',
    dot: 'bg-stone-400',
  },
  published: {
    className: 'badge-success',
    dot: 'bg-emerald-500',
  },
  closed: {
    className: 'badge-warning',
    dot: 'bg-amber-500',
  },
}

export default function StatusBadge({ status = 'draft' }) {
  const value = STATUS_STYLES[status] ? status : 'draft'
  const style = STATUS_STYLES[value]

  return (
    <span className={`${style.className} capitalize`}>
      <span aria-hidden="true" className={`mr-1.5 h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {value}
    </span>
  )
}
