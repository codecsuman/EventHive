import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api, getApiError, getFieldErrors } from '../../api/axios.js'
import { formatEventDate, toDateInput } from '../../utils/eventForm.js'
import { makeLocalId } from '../../utils/localId.js'

const inputClass =
  'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

function FieldError({ message }) {
  if (!message) return null
  return <p className="mt-1 text-sm text-red-700">{message}</p>
}

function TicketsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-32 animate-pulse rounded-2xl bg-stone-200" />
      <div className="h-64 animate-pulse rounded-2xl bg-stone-200" />
    </div>
  )
}

export default function TicketsTab() {
  const { event, setEvent } = useOutletContext()
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [registrationStart, setRegistrationStart] = useState('')
  const [registrationEnd, setRegistrationEnd] = useState('')
  const [maxRegistrations, setMaxRegistrations] = useState('')
  const [categories, setCategories] = useState([])
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [success, setSuccess] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')

    api.get(`/events/${event._id}/tickets`)
      .then(({ data }) => {
        if (!active) return
        setRegistrationStart(toDateInput(data.registrationStart))
        setRegistrationEnd(toDateInput(data.registrationEnd))
        setMaxRegistrations(data.maxRegistrations ? String(data.maxRegistrations) : '')
        setCategories(
          (data.ticketCategories ?? []).map((category) => ({
            ...category,
            tempId: category._id ?? makeLocalId('ticket'),
            description: category.description ?? '',
            quantity: String(category.quantity ?? ''),
          })),
        )
      })
      .catch((requestError) => {
        if (active) setLoadError(getApiError(requestError))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [event._id, reloadKey])

  function addCategory() {
    setCategories((current) => [
      ...current,
      {
        tempId: makeLocalId('ticket'),
        name: '',
        description: '',
        quantity: '50',
        sold: 0,
        isActive: true,
      },
    ])
    setSuccess('')
    setFormError('')
  }

  function updateCategory(tempId, patch) {
    setCategories((current) => current.map((category) => (
      category.tempId === tempId ? { ...category, ...patch } : category
    )))
    setSuccess('')
  }

  function removeCategory(category) {
    if (category.sold > 0) return
    setCategories((current) => current.filter((item) => item.tempId !== category.tempId))
    setSuccess('')
    setFormError('')
  }

  function validateTickets() {
    const errors = {}
    const seenNames = new Set()

    if (categories.length === 0) {
      errors.ticketCategories = 'Add at least one ticket category.'
    }

    categories.forEach((category, index) => {
      const name = category.name.trim()
      const normalizedName = name.toLowerCase()

      if (name.length < 2) {
        errors[`ticketCategories.${index}.name`] = 'Ticket name must be at least 2 characters.'
      } else if (name.length > 50) {
        errors[`ticketCategories.${index}.name`] = 'Ticket name must be 50 characters or fewer.'
      }

      if (name && seenNames.has(normalizedName)) {
        errors[`ticketCategories.${index}.name`] = 'Ticket category names must be unique.'
      }
      seenNames.add(normalizedName)

      if ((category.description ?? '').trim().length > 200) {
        errors[`ticketCategories.${index}.description`] = 'Description must be 200 characters or fewer.'
      }

      const quantity = Number(category.quantity)
      if (!Number.isInteger(quantity) || quantity < 1) {
        errors[`ticketCategories.${index}.quantity`] = 'Quantity must be a whole number of at least 1.'
      } else if (category.sold > 0 && quantity < category.sold) {
        errors[`ticketCategories.${index}.quantity`] = `Quantity cannot be below the ${category.sold} ticket(s) already sold.`
      }
    })

    if (registrationStart && registrationEnd && registrationEnd <= registrationStart) {
      errors.registrationEnd = 'Registration end must be after registration start.'
    }

    const eventDate = toDateInput(event.date)
    if (registrationEnd && eventDate && registrationEnd > eventDate) {
      errors.registrationEnd = 'Registration cannot end after the event date.'
    }

    if (maxRegistrations) {
      const value = Number(maxRegistrations)
      if (!Number.isInteger(value) || value < 1) {
        errors.maxRegistrations = 'Max registrations must be a whole number of at least 1.'
      }
    }

    return errors
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()

    const errors = validateTickets()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setFormError(errors.ticketCategories || 'Please fix the highlighted fields.')
      setSuccess('')
      return
    }

    setSaving(true)
    setFormError('')
    setFieldErrors({})
    setSuccess('')

    try {
      const payload = {
        registrationStart: registrationStart || null,
        registrationEnd: registrationEnd || null,
        maxRegistrations: maxRegistrations ? Number(maxRegistrations) : null,
        ticketCategories: categories.map((category) => ({
          ...(category._id ? { _id: category._id } : {}),
          name: category.name.trim(),
          description: (category.description ?? '').trim(),
          quantity: Number(category.quantity),
          isActive: Boolean(category.isActive),
        })),
      }

      const { data } = await api.put(`/events/${event._id}/tickets`, payload)

      setRegistrationStart(toDateInput(data.registrationStart))
      setRegistrationEnd(toDateInput(data.registrationEnd))
      setMaxRegistrations(data.maxRegistrations ? String(data.maxRegistrations) : '')
      setCategories(
        (data.ticketCategories ?? []).map((category) => ({
          ...category,
          tempId: category._id,
          description: category.description ?? '',
          quantity: String(category.quantity ?? ''),
        })),
      )

      if (typeof setEvent === 'function') {
        setEvent((current) => ({
          ...current,
          registrationStart: data.registrationStart,
          registrationEnd: data.registrationEnd,
          maxRegistrations: data.maxRegistrations,
          ticketCategories: data.ticketCategories,
        }))
      }

      setSuccess('Ticket settings saved.')
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError))
      setFormError(getApiError(requestError))
    } finally {
      setSaving(false)
    }
  }

  const totalSeats = categories.reduce((sum, category) => sum + (Number(category.quantity) || 0), 0)
  const totalSold = categories.reduce((sum, category) => sum + (category.sold ?? 0), 0)
  const limit = Number(maxRegistrations)
  const overLimit = Boolean(maxRegistrations) && Number.isFinite(limit) && totalSeats > limit

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Tickets &amp; capacity</h2>
          <p className="mt-1 text-sm text-stone-600">
            Choose when registration opens and how many seats exist.
          </p>
        </div>
        <button
          type="submit"
          form="tickets-form"
          disabled={saving || loading || Boolean(loadError)}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save tickets'}
        </button>
      </div>

      {formError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {fieldErrors.ticketCategories || formError}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {loading ? (
        <TicketsSkeleton />
      ) : loadError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="text-sm text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
          >
            Try again
          </button>
        </div>
      ) : (
        <form id="tickets-form" onSubmit={handleSubmit} noValidate className="space-y-6">
          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-semibold tracking-tight">Registration window</h3>
            <p className="mt-1 text-sm text-stone-600">
              Registration must end on or before {formatEventDate(event.date)}.
            </p>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="registrationStart" className="text-sm font-medium text-stone-800">
                  Registration start
                </label>
                <input
                  id="registrationStart"
                  type="date"
                  value={registrationStart}
                  onChange={(changeEvent) => {
                    setRegistrationStart(changeEvent.target.value)
                    setSuccess('')
                  }}
                  className={inputClass}
                />
                <FieldError message={fieldErrors.registrationStart} />
              </div>

              <div>
                <label htmlFor="registrationEnd" className="text-sm font-medium text-stone-800">
                  Registration end
                </label>
                <input
                  id="registrationEnd"
                  type="date"
                  max={toDateInput(event.date)}
                  value={registrationEnd}
                  onChange={(changeEvent) => {
                    setRegistrationEnd(changeEvent.target.value)
                    setSuccess('')
                  }}
                  className={inputClass}
                />
                <FieldError message={fieldErrors.registrationEnd} />
              </div>

              <div>
                <label htmlFor="maxRegistrations" className="text-sm font-medium text-stone-800">
                  Max registrations
                </label>
                <input
                  id="maxRegistrations"
                  type="number"
                  min="1"
                  step="1"
                  value={maxRegistrations}
                  onChange={(changeEvent) => {
                    setMaxRegistrations(changeEvent.target.value)
                    setSuccess('')
                  }}
                  placeholder="No limit"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-stone-500">Leave empty for no event-wide limit.</p>
                <FieldError message={fieldErrors.maxRegistrations} />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold tracking-tight">Ticket categories</h3>
                <p className="mt-1 text-sm text-stone-600">
                  Each category has its own seat count. Existing sold counts are preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={addCategory}
                className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
              >
                Add ticket category
              </button>
            </div>

            {categories.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-stone-300 p-6 text-center">
                <p className="text-sm text-stone-600">No ticket categories yet.</p>
                <button
                  type="button"
                  onClick={addCategory}
                  className="mt-3 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
                >
                  Add the first category
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {categories.map((category, index) => {
                  const soldLocked = category.sold > 0

                  return (
                    <div key={category.tempId} className="rounded-xl border border-stone-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span className="mt-2 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <label htmlFor={`ticket-name-${category.tempId}`} className="text-sm font-medium text-stone-800">
                              Name
                            </label>
                            <input
                              id={`ticket-name-${category.tempId}`}
                              type="text"
                              maxLength={50}
                              value={category.name}
                              onChange={(changeEvent) => updateCategory(category.tempId, { name: changeEvent.target.value })}
                              placeholder="For example, Student Pass"
                              className={inputClass}
                            />
                            <FieldError message={fieldErrors[`ticketCategories.${index}.name`]} />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <label className="flex items-center gap-2 text-sm text-stone-700">
                            <input
                              type="checkbox"
                              checked={Boolean(category.isActive)}
                              onChange={(changeEvent) => updateCategory(category.tempId, { isActive: changeEvent.target.checked })}
                              className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                            />
                            Active
                          </label>
                          <button
                            type="button"
                            onClick={() => removeCategory(category)}
                            disabled={soldLocked}
                            title={soldLocked ? 'This category has sold tickets. Set it inactive instead.' : 'Remove category'}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label htmlFor={`ticket-description-${category.tempId}`} className="text-sm font-medium text-stone-800">
                            Description <span className="font-normal text-stone-500">(optional)</span>
                          </label>
                          <input
                            id={`ticket-description-${category.tempId}`}
                            type="text"
                            maxLength={200}
                            value={category.description}
                            onChange={(changeEvent) => updateCategory(category.tempId, { description: changeEvent.target.value })}
                            placeholder="What is included?"
                            className={inputClass}
                          />
                          <FieldError message={fieldErrors[`ticketCategories.${index}.description`]} />
                        </div>

                        <div>
                          <label htmlFor={`ticket-quantity-${category.tempId}`} className="text-sm font-medium text-stone-800">
                            Quantity
                          </label>
                          <div className="flex items-center gap-3">
                            <input
                              id={`ticket-quantity-${category.tempId}`}
                              type="number"
                              min={Math.max(1, category.sold || 0)}
                              step="1"
                              value={category.quantity}
                              onChange={(changeEvent) => updateCategory(category.tempId, { quantity: changeEvent.target.value })}
                              className={inputClass}
                            />
                            <span className="mt-1 shrink-0 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-600">
                              Sold: {category.sold ?? 0}
                            </span>
                          </div>
                          <FieldError message={fieldErrors[`ticketCategories.${index}.quantity`]} />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="text-lg font-semibold tracking-tight">Summary</h3>
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-stone-50 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Total seats</dt>
                <dd className="mt-1 text-2xl font-semibold">{totalSeats}</dd>
              </div>
              <div className="rounded-xl bg-stone-50 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Tickets sold</dt>
                <dd className="mt-1 text-2xl font-semibold">{totalSold}</dd>
              </div>
              <div className="rounded-xl bg-stone-50 p-4">
                <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">Event-wide limit</dt>
                <dd className="mt-1 text-2xl font-semibold">{maxRegistrations || 'No limit'}</dd>
              </div>
            </dl>

            {overLimit && (
              <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                Total seats ({totalSeats}) are more than the event-wide limit ({limit}). Registration will stop
                at {limit}, even if categories still have seats.
              </p>
            )}
          </section>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save tickets'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
