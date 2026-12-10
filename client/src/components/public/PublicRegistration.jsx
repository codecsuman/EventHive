import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, getApiError, getFieldErrors } from '../../api/axios.js'
import DynamicForm from '../DynamicForm.jsx'
import { useToast } from '../../hooks/useToast.js'
import { formatEventDate } from '../../utils/eventForm.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d{10,15}$/

const STATE_STYLES = {
  open: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  not_started: 'border-sky-200 bg-sky-50 text-sky-900',
  ended: 'border-stone-300 bg-stone-100 text-stone-800',
  closed: 'border-amber-200 bg-amber-50 text-amber-900',
  sold_out: 'border-red-200 bg-red-50 text-red-900',
}

function stateMessage(registration) {
  if (registration.state === 'not_started') {
    return registration.registrationStart
      ? `Registration opens on ${formatEventDate(registration.registrationStart)}.`
      : 'Registration has not started yet.'
  }
  if (registration.state === 'ended') return 'Registration has ended.'
  if (registration.state === 'closed') return 'Registration is closed.'
  if (registration.state === 'sold_out') return 'Sold out.'
  return 'Registration is open.'
}

function validateRegistration(fields, values, selectedCategoryId) {
  const errors = {}
  if (!selectedCategoryId) errors.category = 'Choose a ticket category.'

  for (const field of fields) {
    const value = values[field.key]
    const text = typeof value === 'string' ? value.trim() : value

    if (field.required) {
      if (field.type === 'checkbox') {
        if (!Array.isArray(value) || value.length === 0) {
          errors[field.key] = 'Choose at least one option.'
        }
      } else if (text === undefined || text === null || text === '') {
        errors[field.key] = 'This field is required.'
      }
    }

    if (text === undefined || text === null || text === '') continue

    if (field.type === 'email' && !EMAIL_PATTERN.test(String(text))) {
      errors[field.key] = 'Enter a valid email address.'
    }

    if (field.type === 'phone' && !PHONE_PATTERN.test(String(text))) {
      errors[field.key] = 'Phone must be 10 to 15 digits.'
    }

    if (field.type === 'number' && !Number.isFinite(Number(text))) {
      errors[field.key] = 'Enter a valid number.'
    }
  }

  return errors
}

export default function PublicRegistration({ event, onAvailability }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [submitting, setSubmitting] = useState(false)
  const categories = event.ticketCategories ?? []
  const fields = [...(event.formFields ?? [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0),
  )
  const registration = event.registration ?? { state: 'open', remainingSeats: 0 }
  const canRegister = registration.state === 'open'
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')

  useEffect(() => {
    setSelectedCategoryId(
      canRegister ? categories.find((category) => category.available)?.id ?? '' : '',
    )
    setValues({})
    setErrors({})
    setMessage('')
  }, [event.slug])

  function chooseCategory(category) {
    if (!canRegister || !category.available) return
    setSelectedCategoryId(category.id)
    setErrors((current) => ({ ...current, category: undefined }))
    setMessage('')
  }

  function changeValue(key, value) {
    const updated = { ...values, [key]: value }
    setValues(updated)
    const fieldError = validateRegistration(fields, updated, selectedCategoryId)[key]
    setErrors((current) => ({ ...current, [key]: fieldError }))
    setMessage('')
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!canRegister || submitting) return

    const nextErrors = validateRegistration(fields, values, selectedCategoryId)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      setMessage('')
      toast.warning('Please fix the highlighted fields.')
      return
    }

    setSubmitting(true)
    setMessage('')
    const path = `/public/events/${encodeURIComponent(event.slug)}`
    try {
      const { data } = await api.post(`${path}/register`, { ticketCategoryId: selectedCategoryId, answers: values }, { timeout: 60000 })
      toast.success('Registration confirmed!')
      navigate(`/event/${encodeURIComponent(event.slug)}/confirmation`, { state: { receipt: data, expires: Date.now() + 30 * 60_000 } })
    } catch (error) {
      setErrors(getFieldErrors(error))
      const message = getApiError(error)
      setMessage(message)
      toast.error(message)
      if (error.response?.status === 409) {
        try {
          const { data } = await api.get(path)
          onAvailability(data)
          if (!data.ticketCategories.some(category => category.id === selectedCategoryId && category.available)) {
            setSelectedCategoryId(data.ticketCategories.find(category => category.available)?.id ?? '')
          }
        } catch { /* Keep the participant's answers available for another attempt. */ }
      }
    } finally {
      setSubmitting(false)
    }
  }

  const remaining = Math.max(0, Number(registration.remainingSeats) || 0)

  return (
    <div className="space-y-6">
      <div className="text-center">
        <p className="text-sm font-semibold uppercase tracking-wide" style={{ color: 'var(--primary)' }}>
          Registration
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl" style={{ color: 'var(--page-text)' }}>
          Join this event
        </h2>
        <p className="mt-2 text-sm" style={{ color: 'var(--muted-text)' }}>
          {remaining === 1 ? '1 seat remaining' : `${remaining} seats remaining`}
        </p>
      </div>

      <div className={`rounded-xl border p-4 text-sm font-medium ${STATE_STYLES[registration.state] ?? STATE_STYLES.open}`}>
        {stateMessage(registration)}
      </div>

      <section>
        <h3 className="text-lg font-semibold" style={{ color: 'var(--page-text)' }}>
          Choose a ticket
        </h3>

        {categories.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed p-5 text-sm" style={{ borderColor: 'var(--border-color)', color: 'var(--soft-text)' }}>
            No ticket categories are available.
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Ticket category">
            {categories.map((category) => {
              const selected = selectedCategoryId === category.id
              const disabled = submitting || !canRegister || !category.available

              return (
                <button
                  key={category.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => chooseCategory(category)}
                  className="rounded-xl border p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-sm"
                  style={{
                    borderColor: selected ? 'var(--primary)' : 'var(--border-color)',
                    backgroundColor: selected
                      ? 'color-mix(in srgb, var(--primary) 9%, var(--card-bg))'
                      : 'var(--card-bg)',
                    color: 'var(--page-text)',
                  }}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className="font-semibold">{category.name}</span>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: 'var(--muted-bg)',
                        color: category.available ? 'var(--primary)' : 'var(--soft-text)',
                      }}
                    >
                      {category.available
                        ? `${category.remaining} seats left`
                        : 'Sold out'}
                    </span>
                  </span>
                  {category.description && (
                    <span className="mt-2 block text-sm" style={{ color: 'var(--muted-text)' }}>
                      {category.description}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {errors.category && (
          <p className="field-error" role="alert">{errors.category}</p>
        )}
      </section>

      <form onSubmit={handleSubmit} noValidate className="rounded-2xl border p-5 shadow-sm sm:p-6" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--card-bg)' }}>
        <h3 className="text-lg font-semibold" style={{ color: 'var(--page-text)' }}>
          Your details
        </h3>
        <p className="mt-1 text-sm" style={{ color: 'var(--muted-text)' }}>
          {canRegister
            ? 'Complete the form to register.'
            : 'The form is disabled while registration is not open.'}
        </p>

        <div className="mt-5">
          <DynamicForm
            fields={fields}
            values={values}
            onChange={changeValue}
            disabled={!canRegister || submitting}
            errors={errors}
            idPrefix="public-registration"
          />
        </div>

        <button
          type="submit"
          disabled={!canRegister || submitting}
          className="mt-6 w-full rounded-lg px-4 py-3 text-sm font-semibold transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--primary-contrast)',
          }}
        >
          {submitting && <span aria-hidden="true" className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent align-middle" />}
          {submitting ? 'Registering…' : 'Register'}
        </button>

        {message && (
          <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            {message}
          </p>
        )}
      </form>
    </div>
  )
}
