export function publicEventUrl(event) {
  if (event?.publicUrl) return event.publicUrl
  if (!event?.slug) return null

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  return `${origin}/event/${encodeURIComponent(event.slug)}`
}
