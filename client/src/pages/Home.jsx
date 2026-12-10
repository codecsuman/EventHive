import { useEffect, useState } from 'react'
import { api } from '../api/axios.js'
import { useToast } from '../hooks/useToast.js'

export default function Home() {
  const toast = useToast()
  const [health, setHealth] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setHealth(null)
    setError('')
    api.get('/health', { signal: controller.signal })
      .then(({ data }) => {
        if (data.status !== 'ok' || !data.env) throw new Error('Unexpected health response')
        setHealth(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          const message = 'Could not reach the EventHive API. Check the server and try again.'
          setError(message)
          toast.error(message)
        }
      })
    return () => controller.abort()
  }, [attempt, toast])

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-24">
      <header className="mb-10 flex items-center gap-3 text-xl font-bold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-black text-white">
          E
        </span>
        EventHive
      </header>
      <p className="eyebrow">System</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Connection status</h1>
      <p className="mt-3 text-sm leading-6 text-stone-600">
        Live health of the EventHive API and the environment it is running in.
      </p>

      <section aria-live="polite" className="card mt-8 p-6">
        {health ? (
          <dl className="divide-y divide-stone-200/80">
            <div className="flex items-center justify-between gap-4 pb-4">
              <dt className="text-sm text-stone-600">API status</dt>
              <dd className="inline-flex items-center gap-2 font-mono text-sm font-semibold text-emerald-700">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]" />
                {health.status}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 pt-4">
              <dt className="text-sm text-stone-600">Environment</dt>
              <dd className="rounded-lg bg-stone-100 px-2.5 py-1 font-mono text-sm text-stone-700">{health.env}</dd>
            </div>
          </dl>
        ) : error ? (
          <>
            <p className="text-sm font-medium text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => setAttempt(attempt + 1)}
              className="btn-primary mt-4"
            >
              Try again
            </button>
          </>
        ) : (
          <div className="flex items-center gap-3 text-sm text-stone-600">
            <span
              aria-hidden="true"
              className="h-5 w-5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent"
            />
            Checking the API connection…
          </div>
        )}
      </section>
    </main>
  )
}
