const STATUS_STYLES = {
  draft: 'border-stone-200 bg-stone-100 text-stone-700',
  published: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  closed: 'border-red-200 bg-red-50 text-red-700',
}

export default function StatusBadge({ status = 'draft' }) {
  const value = STATUS_STYLES[status] ? status : 'draft'

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_STYLES[value]}`}>
      {value}
    </span>
  )
}
