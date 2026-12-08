import { useState } from 'react'
import { getApiError, getFieldErrors } from '../api/axios.js'
import { useObjectUrl } from '../hooks/useObjectUrl.js'
import {
  EVENT_CATEGORIES,
  buildEventFormData,
  buildInitialValues,
  firstStepWithErrors,
  formatEventDate,
  todayInputValue,
  validateAllSteps,
  validateImageFile,
  validateStep,
} from '../utils/eventForm.js'

const STEP_LABELS = ['Basic details', 'Organizer', 'Media', 'Review']

const inputClass = 'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

const fileClass = 'block w-full text-sm text-stone-600 file:mr-3 file:rounded-md file:border-0 file:bg-stone-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-stone-700'

function FieldError({ id, message }) {
  if (!message) return null
  return <p id={id} className="mt-1 text-sm text-red-700">{message}</p>
}

function ReviewItem({ label, value }) {
  return (
    <div className="rounded-xl bg-stone-50 p-4">
      <dt className="text-xs font-medium uppercase tracking-wide text-stone-500">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-stone-800">{value || '—'}</dd>
    </div>
  )
}

function StepIndicator({ currentStep }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-4">
      {STEP_LABELS.map((label, index) => {
        const number = index + 1
        const active = number === currentStep
        const complete = number < currentStep

        return (
          <li
            key={label}
            className={`rounded-xl border px-3 py-2 ${
              active
                ? 'border-amber-300 bg-amber-50'
                : complete
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-stone-200 bg-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full text-xs font-bold ${
                  active
                    ? 'bg-amber-500 text-white'
                    : complete
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-200 text-stone-600'
                }`}
              >
                {complete ? '✓' : number}
              </span>
              <span className="text-sm font-medium text-stone-800">{label}</span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default function EventForm({ mode = 'create', initialData = null, onSubmit }) {
  const [values, setValues] = useState(() => buildInitialValues(initialData))
  const [step, setStep] = useState(1)
  const [bannerFile, setBannerFile] = useState(null)
  const [logoFile, setLogoFile] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const selectedBannerUrl = useObjectUrl(bannerFile)
  const selectedLogoUrl = useObjectUrl(logoFile)
  const bannerPreview = selectedBannerUrl || initialData?.banner || ''
  const logoPreview = selectedLogoUrl || initialData?.logo || ''

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
    setFormError('')
  }

  function handleImageChange(event, field) {
    const file = event.target.files?.[0] ?? null
    const setFile = field === 'banner' ? setBannerFile : setLogoFile

    setFieldErrors((current) => ({ ...current, [field]: undefined }))
    setFormError('')

    if (!file) {
      setFile(null)
      return
    }

    const message = validateImageFile(file)
    if (message) {
      setFile(null)
      event.target.value = ''
      setFieldErrors((current) => ({ ...current, [field]: message }))
      return
    }

    setFile(file)
  }

  function handleNext() {
    const errors = validateStep(step, values, {
      allowPastDate: mode === 'edit',
      bannerFile,
      logoFile,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setFormError('')
    setStep((current) => Math.min(4, current + 1))
  }

  function handleBack() {
    setFieldErrors({})
    setFormError('')
    setStep((current) => Math.max(1, current - 1))
  }

  async function handleSubmit(event) {
    event.preventDefault()

    const errors = validateAllSteps(values, {
      allowPastDate: mode === 'edit',
      bannerFile,
      logoFile,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setStep(firstStepWithErrors(errors))
      return
    }

    setFieldErrors({})
    setFormError('')
    setSubmitting(true)

    try {
      await onSubmit(buildEventFormData(values, bannerFile, logoFile))
    } catch (error) {
      const serverErrors = getFieldErrors(error)
      setFormError(getApiError(error))
      setFieldErrors(serverErrors)

      const targetStep = firstStepWithErrors(serverErrors)
      if (targetStep < 4) setStep(targetStep)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <StepIndicator currentStep={step} />

      {formError && (
        <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-8">
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="text-sm font-medium text-stone-800">Event name</label>
              <input
                id="name"
                name="name"
                type="text"
                value={values.name}
                onChange={handleChange}
                placeholder="Annual tech conference"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                className={inputClass}
              />
              <FieldError id="name-error" message={fieldErrors.name} />
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="description" className="text-sm font-medium text-stone-800">Description</label>
                <span className="text-xs text-stone-500">{values.description.length}/5000</span>
              </div>
              <textarea
                id="description"
                name="description"
                rows={6}
                maxLength={5000}
                value={values.description}
                onChange={handleChange}
                placeholder="What will attendees experience?"
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'description-error' : undefined}
                className={inputClass}
              />
              <FieldError id="description-error" message={fieldErrors.description} />
            </div>

            <div>
              <label htmlFor="category" className="text-sm font-medium text-stone-800">Category</label>
              <select
                id="category"
                name="category"
                value={values.category}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.category)}
                aria-describedby={fieldErrors.category ? 'category-error' : undefined}
                className={inputClass}
              >
                <option value="">Choose a category</option>
                {EVENT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              <FieldError id="category-error" message={fieldErrors.category} />
            </div>

            <div>
              <label htmlFor="date" className="text-sm font-medium text-stone-800">Date</label>
              <input
                id="date"
                name="date"
                type="date"
                min={mode === 'create' ? todayInputValue() : undefined}
                value={values.date}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.date)}
                aria-describedby={fieldErrors.date ? 'date-error' : undefined}
                className={inputClass}
              />
              <FieldError id="date-error" message={fieldErrors.date} />
            </div>

            <div>
              <label htmlFor="startTime" className="text-sm font-medium text-stone-800">Start time</label>
              <input
                id="startTime"
                name="startTime"
                type="time"
                value={values.startTime}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.startTime)}
                aria-describedby={fieldErrors.startTime ? 'start-time-error' : undefined}
                className={inputClass}
              />
              <FieldError id="start-time-error" message={fieldErrors.startTime} />
            </div>

            <div>
              <label htmlFor="endTime" className="text-sm font-medium text-stone-800">End time</label>
              <input
                id="endTime"
                name="endTime"
                type="time"
                value={values.endTime}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.endTime)}
                aria-describedby={fieldErrors.endTime ? 'end-time-error' : undefined}
                className={inputClass}
              />
              <FieldError id="end-time-error" message={fieldErrors.endTime} />
            </div>

            <div className="sm:col-span-2">
              <span className="text-sm font-medium text-stone-800">Mode</span>
              <div className="mt-2 flex flex-wrap gap-4">
                {['offline', 'online'].map((modeValue) => (
                  <label key={modeValue} className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="radio"
                      name="mode"
                      value={modeValue}
                      checked={values.mode === modeValue}
                      onChange={handleChange}
                      className="h-4 w-4 border-stone-300 text-amber-600 focus:ring-amber-500"
                    />
                    {modeValue === 'offline' ? 'Offline' : 'Online'}
                  </label>
                ))}
              </div>
              <FieldError id="mode-error" message={fieldErrors.mode} />
            </div>

            {values.mode === 'offline' ? (
              <div className="sm:col-span-2">
                <label htmlFor="venue" className="text-sm font-medium text-stone-800">Venue</label>
                <input
                  id="venue"
                  name="venue"
                  type="text"
                  value={values.venue}
                  onChange={handleChange}
                  placeholder="Main auditorium, campus address"
                  aria-invalid={Boolean(fieldErrors.venue)}
                  aria-describedby={fieldErrors.venue ? 'venue-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="venue-error" message={fieldErrors.venue} />
              </div>
            ) : (
              <div className="sm:col-span-2">
                <label htmlFor="meetingLink" className="text-sm font-medium text-stone-800">Meeting link</label>
                <input
                  id="meetingLink"
                  name="meetingLink"
                  type="url"
                  value={values.meetingLink}
                  onChange={handleChange}
                  placeholder="https://meet.example.com/event"
                  aria-invalid={Boolean(fieldErrors.meetingLink)}
                  aria-describedby={fieldErrors.meetingLink ? 'meeting-link-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="meeting-link-error" message={fieldErrors.meetingLink} />
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h2 className="text-lg font-semibold tracking-tight">Organizer details</h2>
              <p className="mt-1 text-sm text-stone-600">The person or team running this event.</p>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="organizer-name" className="text-sm font-medium text-stone-800">Organizer name</label>
              <input
                id="organizer-name"
                name="organizer.name"
                type="text"
                value={values['organizer.name']}
                onChange={handleChange}
                placeholder="Events team"
                aria-invalid={Boolean(fieldErrors['organizer.name'])}
                aria-describedby={fieldErrors['organizer.name'] ? 'organizer-name-error' : undefined}
                className={inputClass}
              />
              <FieldError id="organizer-name-error" message={fieldErrors['organizer.name']} />
            </div>

            <div>
              <label htmlFor="organizer-email" className="text-sm font-medium text-stone-800">Organizer email <span className="font-normal text-stone-500">(optional)</span></label>
              <input
                id="organizer-email"
                name="organizer.email"
                type="email"
                value={values['organizer.email']}
                onChange={handleChange}
                placeholder="organizer@example.com"
                aria-invalid={Boolean(fieldErrors['organizer.email'])}
                aria-describedby={fieldErrors['organizer.email'] ? 'organizer-email-error' : undefined}
                className={inputClass}
              />
              <FieldError id="organizer-email-error" message={fieldErrors['organizer.email']} />
            </div>

            <div>
              <label htmlFor="organizer-phone" className="text-sm font-medium text-stone-800">Organizer phone <span className="font-normal text-stone-500">(optional)</span></label>
              <input
                id="organizer-phone"
                name="organizer.phone"
                type="tel"
                value={values['organizer.phone']}
                onChange={handleChange}
                placeholder="9876543210"
                aria-invalid={Boolean(fieldErrors['organizer.phone'])}
                aria-describedby={fieldErrors['organizer.phone'] ? 'organizer-phone-error' : undefined}
                className={inputClass}
              />
              <FieldError id="organizer-phone-error" message={fieldErrors['organizer.phone']} />
            </div>

            <div className="border-t border-stone-200 pt-5 sm:col-span-2">
              <h2 className="text-lg font-semibold tracking-tight">Contact details</h2>
              <p className="mt-1 text-sm text-stone-600">Where attendees can ask questions.</p>
            </div>

            <div>
              <label htmlFor="contact-email" className="text-sm font-medium text-stone-800">Contact email</label>
              <input
                id="contact-email"
                name="contact.email"
                type="email"
                value={values['contact.email']}
                onChange={handleChange}
                placeholder="help@example.com"
                aria-invalid={Boolean(fieldErrors['contact.email'])}
                aria-describedby={fieldErrors['contact.email'] ? 'contact-email-error' : undefined}
                className={inputClass}
              />
              <FieldError id="contact-email-error" message={fieldErrors['contact.email']} />
            </div>

            <div>
              <label htmlFor="contact-phone" className="text-sm font-medium text-stone-800">Contact phone <span className="font-normal text-stone-500">(optional)</span></label>
              <input
                id="contact-phone"
                name="contact.phone"
                type="tel"
                value={values['contact.phone']}
                onChange={handleChange}
                placeholder="9876543210"
                aria-invalid={Boolean(fieldErrors['contact.phone'])}
                aria-describedby={fieldErrors['contact.phone'] ? 'contact-phone-error' : undefined}
                className={inputClass}
              />
              <FieldError id="contact-phone-error" message={fieldErrors['contact.phone']} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Event media</h2>
              <p className="mt-1 text-sm text-stone-600">Images are optional and can be replaced later.</p>
            </div>

            <div>
              <label htmlFor="banner" className="text-sm font-medium text-stone-800">Banner <span className="font-normal text-stone-500">(optional)</span></label>
              <div className="mt-2">
                {bannerPreview ? (
                  <img src={bannerPreview} alt="Banner preview" className="h-40 w-full rounded-xl border border-stone-200 object-cover sm:h-52" />
                ) : (
                  <div className="grid h-40 place-items-center rounded-xl border-2 border-dashed border-stone-300 text-sm text-stone-400 sm:h-52">
                    No banner selected
                  </div>
                )}
                <input
                  id="banner"
                  name="banner"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleImageChange(event, 'banner')}
                  className={`mt-3 ${fileClass}`}
                />
                <p className="mt-1 text-xs text-stone-500">JPG, PNG or WebP, up to 2 MB.</p>
                <FieldError id="banner-error" message={fieldErrors.banner} />
              </div>
            </div>

            <div>
              <label htmlFor="logo" className="text-sm font-medium text-stone-800">Logo <span className="font-normal text-stone-500">(optional)</span></label>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo preview" className="h-20 w-20 rounded-xl border border-stone-200 object-cover" />
                ) : (
                  <div className="grid h-20 w-20 place-items-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-400">
                    Logo
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <input
                    id="logo"
                    name="logo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => handleImageChange(event, 'logo')}
                    className={fileClass}
                  />
                  <p className="mt-1 text-xs text-stone-500">JPG, PNG or WebP, up to 2 MB.</p>
                  <FieldError id="logo-error" message={fieldErrors.logo} />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-8">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Review your event</h2>
              <p className="mt-1 text-sm text-stone-600">Check the details before saving.</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Event details</h3>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <ReviewItem label="Name" value={values.name} />
                <ReviewItem label="Category" value={values.category} />
                <ReviewItem label="Date" value={formatEventDate(values.date)} />
                <ReviewItem label="Time" value={`${values.startTime} – ${values.endTime}`} />
                <ReviewItem label="Mode" value={values.mode === 'online' ? 'Online' : 'Offline'} />
                <ReviewItem label={values.mode === 'online' ? 'Meeting link' : 'Venue'} value={values.mode === 'online' ? values.meetingLink : values.venue} />
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Description</h3>
              <p className="mt-2 whitespace-pre-line rounded-xl bg-stone-50 p-4 text-sm text-stone-700">
                {values.description || '—'}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Organizer and contact</h3>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                <ReviewItem label="Organizer" value={values['organizer.name']} />
                <ReviewItem label="Organizer email" value={values['organizer.email']} />
                <ReviewItem label="Organizer phone" value={values['organizer.phone']} />
                <ReviewItem label="Contact email" value={values['contact.email']} />
                <ReviewItem label="Contact phone" value={values['contact.phone']} />
              </dl>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Media</h3>
              <div className="mt-3 flex flex-wrap gap-5">
                <div>
                  <p className="text-xs font-medium text-stone-500">Banner</p>
                  {bannerPreview ? (
                    <img src={bannerPreview} alt="Banner preview" className="mt-1 h-28 w-64 rounded-xl border border-stone-200 object-cover" />
                  ) : (
                    <div className="mt-1 grid h-28 w-64 place-items-center rounded-xl border border-dashed border-stone-300 text-sm text-stone-400">
                      No banner
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-stone-500">Logo</p>
                  {logoPreview ? (
                    <img src={logoPreview} alt="Logo preview" className="mt-1 h-20 w-20 rounded-xl border border-stone-200 object-cover" />
                  ) : (
                    <div className="mt-1 grid h-20 w-20 place-items-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-400">
                      No logo
                    </div>
                  )}
                </div>
              </div>
            </div>

            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              {mode === 'create'
                ? 'This event will be saved as a draft. Publishing tools arrive in a later phase.'
                : 'Your changes will be saved immediately. Publishing tools arrive in a later phase.'}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5">
          <button
            type="button"
            onClick={handleBack}
            disabled={step === 1 || submitting}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Back
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
            >
              Next
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Saving…' : mode === 'create' ? 'Save as draft' : 'Save changes'}
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
