const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function parseDateValue(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value
  }

  if (typeof value !== 'string') return null

  const text = value.trim()
  if (!text) return null

  if (DATE_ONLY_PATTERN.test(text)) {
    const [year, month, day] = text.split('-').map(Number)
    const parsed = new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
    if (
      parsed.getUTCFullYear() !== year
      || parsed.getUTCMonth() !== month - 1
      || parsed.getUTCDate() !== day
    ) {
      return null
    }
    return parsed
  }

  const parsed = new Date(text)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

export function dateKey(value) {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}
