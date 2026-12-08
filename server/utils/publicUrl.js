import { env } from '../config/env.js'

export function publicEventUrl(slug) {
  if (!slug) return null
  return `${env.CLIENT_URL.replace(/\/+$/, '')}/event/${encodeURIComponent(slug)}`
}

export function withPublicUrl(event) {
  const payload = event?.toObject ? event.toObject() : { ...event }
  delete payload.__v
  payload.publicUrl = publicEventUrl(payload.slug)
  return payload
}
