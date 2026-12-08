import { Event } from '../models/Event.js'

const MAX_SLUG_LENGTH = 60
const MAX_ATTEMPTS = 100

function cleanSlugBase(value) {
  const normalized = String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '')

  return normalized || 'event'
}

function withSuffix(base, suffix) {
  const suffixText = suffix > 1 ? `-${suffix}` : ''
  const room = MAX_SLUG_LENGTH - suffixText.length
  const trimmed = base.slice(0, Math.max(1, room)).replace(/-+$/g, '') || 'event'
  return `${trimmed}${suffixText}`
}

/**
 * Build a readable, stable slug and add -2, -3, ... when the name is taken.
 * The unique database index remains the final guard against two publishes
 * choosing the same slug at the same time.
 */
export async function generateUniqueSlug(name, excludeEventId = null) {
  const base = cleanSlugBase(name)
  const filter = excludeEventId
    ? { slug: { $regex: `^${base}(?:-\\d+)?$` }, _id: { $ne: excludeEventId } }
    : { slug: { $regex: `^${base}(?:-\\d+)?$` } }

  const existing = await Event.find(filter).select('slug').lean()
  const used = new Set(existing.map((event) => event.slug))

  for (let suffix = 1; suffix <= MAX_ATTEMPTS; suffix += 1) {
    const candidate = withSuffix(base, suffix)
    if (!used.has(candidate)) return candidate
  }

  return `${base.slice(0, 45)}-${Date.now().toString(36)}`
}
