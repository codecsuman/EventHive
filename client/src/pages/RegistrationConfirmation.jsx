import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'

export default function RegistrationConfirmation() {
  const { slug } = useParams()
  const { state } = useLocation()
  const [copyStatus, setCopyStatus] = useState('')
  const receipt = state?.expires > Date.now() && state.receipt?.slug === slug ? state.receipt : null

  async function copyId() {
    try {
      await navigator.clipboard.writeText(receipt.registrationId)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Select the ID above to copy it manually.')
    }
  }

  return <main className="mx-auto max-w-lg px-5 py-12">
    <section className="space-y-5 rounded-2xl border bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold">{receipt ? '✓ Registration successful' : 'Registration confirmation'}</h1>
      {receipt ? <>
        <p>{receipt.fullName}, your place at <strong>{receipt.eventName}</strong> is confirmed.</p>
        <dl className="space-y-3">
          {[['Registration ID', receipt.registrationId], ['Ticket', receipt.ticketCategoryName], ['When', receipt.schedule], ['Where', receipt.location]].map(([key,value]) =>
            <div key={key}><dt className="text-sm text-stone-600">{key}</dt><dd className="break-words font-medium">{value}</dd></div>)}
        </dl>
        <button type="button" onClick={copyId} className="rounded-lg border px-3 py-2">Copy registration ID</button>
        <span role="status" className="ml-2 text-sm">{copyStatus}</span>
        <p>{receipt.emailStatus === 'sent' ? 'Your confirmation email was accepted for delivery.' : 'Your booking is confirmed. We could not deliver the email. Keep your registration ID.'}</p>
      </> : <p>The receipt is no longer available in this tab. Check your confirmation email or contact the organizer.</p>}
      <Link className="inline-block font-medium underline" to={`/event/${encodeURIComponent(slug)}`}>Back to event</Link>
    </section>
  </main>
}
