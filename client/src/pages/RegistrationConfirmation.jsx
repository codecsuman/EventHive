import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useToast } from '../hooks/useToast.js'

export default function RegistrationConfirmation() {
  const { slug } = useParams()
  const { state } = useLocation()
  const toast = useToast()
  const [copyStatus, setCopyStatus] = useState('')
  const receipt = state?.expires > Date.now() && state.receipt?.slug === slug ? state.receipt : null

  async function copyId() {
    try {
      await navigator.clipboard.writeText(receipt.registrationId)
      setCopyStatus('Copied')
      toast.success('Registration ID copied.')
    } catch {
      setCopyStatus('Select the ID above to copy it manually.')
      toast.info('Copy the registration ID manually.')
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-4 py-12 sm:px-5">
      <section className="card overflow-hidden">
        <div
          className={`h-1.5 w-full ${
            receipt
              ? 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-amber-500'
              : 'bg-gradient-to-r from-stone-300 to-stone-400'
          }`}
        />

        <div className="space-y-5 p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <span
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-full ${
                receipt ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-500'
              }`}
            >
              {receipt ? (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-6 w-6">
                  <path
                    fillRule="evenodd"
                    d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.79 6.8-6.79a1 1 0 0 1 1.4 0Z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-6 w-6">
                  <path
                    fillRule="evenodd"
                    d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm0 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-.75 4a.75.75 0 0 0 0 1.5h.25v3h-.25a.75.75 0 0 0 0 1.5h2a.75.75 0 0 0 0-1.5h-.25v-3.75a.75.75 0 0 0-.75-.75h-1Z"
                    clipRule="evenodd"
                  />
                </svg>
              )}
            </span>

            <div>
              <p className="eyebrow">{receipt ? 'Confirmed' : 'Receipt'}</p>
              <h1 className="mt-1 text-2xl font-semibold tracking-tight text-stone-900">
                {receipt ? 'Registration successful' : 'Registration confirmation'}
              </h1>
            </div>
          </div>

          {receipt ? (
            <>
              <p className="text-sm leading-6 text-stone-600">
                <span className="font-semibold text-stone-900">{receipt.fullName}</span>, your place at{' '}
                <span className="font-semibold text-stone-900">{receipt.eventName}</span> is confirmed.
              </p>

              <dl className="grid gap-3 rounded-2xl border border-stone-200/80 bg-stone-50/70 p-4 sm:grid-cols-2">
                {[
                  ['Registration ID', receipt.registrationId],
                  ['Ticket', receipt.ticketCategoryName],
                  ['When', receipt.schedule],
                  ['Where', receipt.location],
                ].map(([key, value]) => (
                  <div key={key} className={key === 'Registration ID' ? 'sm:col-span-2' : ''}>
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">{key}</dt>
                    <dd className="mt-1 break-words font-medium text-stone-900">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" onClick={copyId} className="btn-secondary btn-sm">
                  Copy registration ID
                </button>
                <span role="status" className="text-sm text-stone-500">{copyStatus}</span>
              </div>

              <p
                className={`rounded-xl px-4 py-3 text-sm ${
                  receipt.emailStatus === 'sent'
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                {receipt.emailStatus === 'sent'
                  ? 'Your confirmation email was accepted for delivery.'
                  : 'Your booking is confirmed. We could not deliver the email. Keep your registration ID.'}
              </p>
            </>
          ) : (
            <p className="text-sm leading-6 text-stone-600">
              The receipt is no longer available in this tab. Check your confirmation email or contact the organizer.
            </p>
          )}

          <Link
            to={`/event/${encodeURIComponent(slug)}`}
            className="btn-ghost px-0 text-amber-700 hover:bg-transparent hover:text-amber-800"
          >
            ← Back to event
          </Link>
        </div>
      </section>
    </main>
  )
}
