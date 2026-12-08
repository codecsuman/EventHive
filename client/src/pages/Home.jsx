import { useEffect, useState } from 'react'
import { api } from '../api/axios.js'

export default function Home() {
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
        if (!controller.signal.aborted) setError('Could not reach the EventHive API. Check the server and try again.')
      })
    return () => controller.abort()
  }, [attempt])

  return (
    <main className="mx-auto max-w-2xl px-6 py-12 sm:py-24">
      <header className="mb-10 flex items-center gap-3 text-xl font-bold">
        <span aria-hidden="true" className="h-5 w-5 rotate-12 rounded-md bg-amber-500" />
        EventHive
      </header>
      <h1 className="mb-6 text-3xl font-semibold tracking-tight sm:text-4xl">Connection status</h1>
      <section aria-live="polite" className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        {health ? (
          <dl className="divide-y divide-stone-200">
            <div className="flex justify-between gap-4 pb-4">
              <dt>API status</dt>
              <dd className="font-mono font-semibold text-emerald-700">{health.status}</dd>
            </div>
            <div className="flex justify-between gap-4 pt-4">
              <dt>Environment</dt>
              <dd className="font-mono">{health.env}</dd>
            </div>
          </dl>
        ) : error ? (
          <>
            <p className="text-red-800">{error}</p>
            <button onClick={() => setAttempt(attempt + 1)} className="mt-4 rounded-md bg-stone-900 px-4 py-2 text-white">Try again</button>
          </>
        ) : <p>Checking the API connection…</p>}
      </section>
    </main>
  )
}
