import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api, getApiError } from '../../api/axios.js'
import { todayInputValue, toDateInput } from '../../utils/eventForm.js'
import { publicEventUrl } from '../../utils/publicEvent.js'
import ConfirmDialog from '../ConfirmDialog.jsx'
import StatusBadge from '../StatusBadge.jsx'

const ACTION_MESSAGES = {
  publish: 'Event published.',
  unpublish: 'Event unpublished. The public link now returns not found.',
  close: 'Registrations closed. The public page is still visible.',
  reopen: 'Registrations reopened.',
}

function ChecklistItem({ ready, children }) {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      <span
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${
          ready
            ? 'bg-emerald-100 text-emerald-700'
            : 'bg-amber-100 text-amber-800'
        }`}
        aria-hidden="true"
      >
        {ready ? '✓' : '!'}
      </span>
      <span className={ready ? 'text-stone-700' : 'font-medium text-amber-900'}>{children}</span>
    </li>
  )
}

export default function PublishPanel() {
  const { event, setEvent } = useOutletContext()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [missing, setMissing] = useState([])
  const [success, setSuccess] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [copied, setCopied] = useState(false)

  const status = event.status ?? 'draft'
  const publicUrl = publicEventUrl(event)
  const formKeys = new Set((event.formFields ?? []).map((field) => field.key))
  const aboutText = (event.sections ?? [])
    .find((section) => section.type === 'about')
    ?.content?.text
    ?.trim()
  const checks = [
    {
      ready: Boolean(toDateInput(event.date) && toDateInput(event.date) >= todayInputValue()),
      label: 'Event date is today or in the future',
    },
    {
      ready: (event.ticketCategories ?? []).some((category) => category.isActive),
      label: 'At least one active ticket category',
    },
    {
      ready: formKeys.has('full_name') && formKeys.has('email'),
      label: 'Full Name and Email fields on the registration form',
    },
    {
      ready: Boolean(aboutText),
      label: 'Some text in the About section',
    },
  ]

  async function runAction(action) {
    setBusy(action)
    setError('')
    setMissing([])
    setSuccess('')
    setCopied(false)

    try {
      const { data } = await api.post(`/events/${event._id}/${action}`)
      setEvent(data.event)
      setSuccess(ACTION_MESSAGES[action] ?? 'Event updated.')
      return true
    } catch (requestError) {
      setError(getApiError(requestError))
      setMissing(requestError.response?.data?.missing ?? [])
      return false
    } finally {
      setBusy('')
    }
  }

  function askConfirmation(action) {
    setError('')
    setMissing([])
    setSuccess('')

    if (action === 'unpublish') {
      setConfirm({
        action,
        title: 'Unpublish this event?',
        message: 'The public page will disappear immediately. The slug is kept, so publishing again uses the same link.',
        confirmLabel: 'Unpublish',
      })
      return
    }

    if (action === 'close') {
      setConfirm({
        action,
        title: 'Close registrations?',
        message: 'The public page stays visible, but the form and ticket selection will be disabled.',
        confirmLabel: 'Close registrations',
      })
    }
  }

  async function handleConfirm() {
    if (!confirm) return
    const ok = await runAction(confirm.action)
    if (ok) setConfirm(null)
  }

  async function copyPublicLink() {
    if (!publicUrl) return

    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.prompt('Copy this public link:', publicUrl)
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">Publishing</h2>
            <StatusBadge status={status} />
          </div>
          <p className="mt-1 text-sm text-stone-600">
            Publish a safe, public page at a stable link. Drafts and unpublished events return not found.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <h3 className="text-sm font-semibold text-stone-900">Before publishing</h3>
          <ul className="mt-3 space-y-2.5">
            {checks.map((check) => (
              <ChecklistItem key={check.label} ready={check.ready}>
                {check.label}
              </ChecklistItem>
            ))}
          </ul>

          {!checks.every((check) => check.ready) && status === 'draft' && (
            <p className="mt-3 text-sm text-stone-600">
              Fix the warnings above, then publish.
              <Link
                to={`/events/${event._id}/page`}
                className="ml-1 font-medium text-amber-700 underline-offset-2 hover:underline"
              >
                Open the landing page builder
              </Link>
              .
            </p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold text-stone-900">Actions</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {status === 'draft' && (
              <button
                type="button"
                onClick={() => runAction('publish')}
                disabled={Boolean(busy)}
                className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy === 'publish' ? 'Publishing…' : 'Publish event'}
              </button>
            )}

            {status === 'published' && (
              <>
                <button
                  type="button"
                  onClick={() => askConfirmation('close')}
                  disabled={Boolean(busy)}
                  className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-900 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'close' ? 'Closing…' : 'Close registrations'}
                </button>
                <button
                  type="button"
                  onClick={() => askConfirmation('unpublish')}
                  disabled={Boolean(busy)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'unpublish' ? 'Unpublishing…' : 'Unpublish'}
                </button>
              </>
            )}

            {status === 'closed' && (
              <>
                <button
                  type="button"
                  onClick={() => runAction('reopen')}
                  disabled={Boolean(busy)}
                  className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'reopen' ? 'Reopening…' : 'Reopen registrations'}
                </button>
                <button
                  type="button"
                  onClick={() => askConfirmation('unpublish')}
                  disabled={Boolean(busy)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy === 'unpublish' ? 'Unpublishing…' : 'Unpublish'}
                </button>
              </>
            )}
          </div>

          {(status === 'published' || status === 'closed') && publicUrl && (
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Public link</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  aria-label="Public event link"
                  className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-700"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={copyPublicLink}
                    className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    {copied ? 'Copied' : 'Copy link'}
                  </button>
                  <a
                    href={publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-stone-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
                  >
                    Open page
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div aria-live="polite">
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
            {missing.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {missing.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
          </div>
        )}
        {success && !error && (
          <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {success}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title ?? ''}
        message={confirm?.message ?? ''}
        confirmLabel={confirm?.confirmLabel ?? 'Confirm'}
        busy={Boolean(confirm && busy === confirm.action)}
        error={confirm ? error : ''}
        onCancel={() => {
          if (!busy) setConfirm(null)
        }}
        onConfirm={handleConfirm}
      />
    </section>
  )
}
