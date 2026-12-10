import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, getApiError } from '../api/axios.js'
import LandingPage from '../components/landing/LandingPage.jsx'
import PublicRegistration from '../components/public/PublicRegistration.jsx'
import { useToast } from '../hooks/useToast.js'

function EventSkeleton() {
  return (
    <div className="min-h-screen bg-stone-50">
      <div className="h-80 animate-pulse bg-stone-200" />
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-12">
        <div className="h-8 w-1/2 animate-pulse rounded bg-stone-200" />
        <div className="h-4 w-full animate-pulse rounded bg-stone-200" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-stone-200" />
        <div className="h-56 animate-pulse rounded-2xl bg-stone-200" />
      </div>
    </div>
  )
}

function updateMetaTags(event) {
  const previousTitle = document.title
  document.title = event.name || 'Event'

  const definitions = [
    ['name', 'description', event.description || ''],
    ['property', 'og:title', event.name || 'Event'],
    ['property', 'og:description', event.description || ''],
    event.banner ? ['property', 'og:image', event.banner] : null,
  ].filter(Boolean)

  const changes = []

  for (const [attribute, key, content] of definitions) {
    let tag = document.head.querySelector(`meta[${attribute}="${key}"]`)
    const existed = Boolean(tag)

    if (!tag) {
      tag = document.createElement('meta')
      tag.setAttribute(attribute, key)
      document.head.appendChild(tag)
    }

    changes.push({
      tag,
      existed,
      previousContent: existed ? tag.getAttribute('content') : null,
    })

    tag.setAttribute('content', content)
  }

  return () => {
    document.title = previousTitle

    for (const change of changes.reverse()) {
      if (change.existed) {
        change.tag.setAttribute('content', change.previousContent ?? '')
      } else {
        change.tag.remove()
      }
    }
  }
}

export default function PublicEvent() {
  const { slug } = useParams()
  const toast = useToast()
  const [event, setEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setEvent(null)
    setNotFound(false)
    setError('')

    api.get(`/public/events/${encodeURIComponent(slug ?? '')}`)
      .then(({ data }) => {
        if (active) setEvent(data)
      })
      .catch((requestError) => {
        if (!active) return
        if (requestError.response?.status === 404) {
          setNotFound(true)
        } else {
          const message = getApiError(requestError)
          setError(message)
          toast.error(message)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [slug, reloadKey, toast])

  useEffect(() => {
    if (!event) return undefined
    return updateMetaTags(event)
  }, [event])

  if (loading) return <EventSkeleton />

  if (notFound) {
    return (
      <div className="grid min-h-screen place-items-center px-4 py-12">
        <div className="card w-full max-w-lg p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-amber-700">EventHive</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-stone-900">Event not found</h1>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            This event may not be published yet, or the link may be incorrect.
          </p>
          <Link to="/status" className="btn-primary mt-6">
            Go to home
          </Link>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid min-h-screen place-items-center px-4 py-12">
        <div className="card w-full max-w-lg border-red-200 bg-red-50/60 p-8 text-center">
          <h1 className="text-xl font-semibold text-red-900">Could not load this event</h1>
          <p className="mt-2 text-sm text-red-800">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn-primary mt-5"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!event) return null

  return (
    <LandingPage
      event={event}
      pageContent={event.pageContent}
      sections={event.sections}
      theme={event.theme}
      registration={<PublicRegistration event={event} onAvailability={setEvent} />}
    />
  )
}
