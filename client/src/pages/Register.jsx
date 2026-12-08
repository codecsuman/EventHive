import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError, getFieldErrors } from '../api/axios.js'
import { useAuth } from '../context/AuthContext.jsx'

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  description: '',
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024
const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const inputClass = 'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

function validateForm(values) {
  const errors = {}
  const name = values.name.trim()

  if (name.length < 2) errors.name = 'Name must be at least 2 characters.'
  else if (name.length > 100) errors.name = 'Name must be 100 characters or fewer.'

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!/^\d{10,15}$/.test(values.phone.trim())) {
    errors.phone = 'Phone must be 10 to 15 digits.'
  }

  if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (!/[A-Za-z]/.test(values.password)) {
    errors.password = 'Password must include at least one letter.'
  } else if (!/\d/.test(values.password)) {
    errors.password = 'Password must include at least one number.'
  }

  if (values.description.trim().length > 500) {
    errors.description = 'Description must be 500 characters or fewer.'
  }

  return errors
}

function FieldError({ id, message }) {
  if (!message) return null
  return <p id={id} className="mt-1 text-sm text-red-700">{message}</p>
}

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(INITIAL_FORM)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview('')
      return undefined
    }

    const previewUrl = URL.createObjectURL(logoFile)
    setLogoPreview(previewUrl)
    return () => URL.revokeObjectURL(previewUrl)
  }, [logoFile])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
    setFormError('')
  }

  function handleLogoChange(event) {
    const file = event.target.files?.[0] ?? null
    setFieldErrors((current) => ({ ...current, logo: undefined }))
    setFormError('')

    if (!file) {
      setLogoFile(null)
      return
    }

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setLogoFile(null)
      setFieldErrors((current) => ({ ...current, logo: 'Logo must be a JPG, PNG or WebP image.' }))
      event.target.value = ''
      return
    }

    if (file.size > MAX_LOGO_BYTES) {
      setLogoFile(null)
      setFieldErrors((current) => ({ ...current, logo: 'Logo must be 2 MB or smaller.' }))
      event.target.value = ''
      return
    }

    setLogoFile(file)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setFormError('')

    const clientErrors = validateForm(form)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setFieldErrors({})
    setSubmitting(true)

    try {
      const payload = new FormData()
      payload.append('name', form.name.trim())
      payload.append('email', form.email.trim())
      payload.append('phone', form.phone.trim())
      payload.append('password', form.password)
      payload.append('description', form.description.trim())
      if (logoFile) payload.append('logo', logoFile)

      await register(payload)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(getApiError(error))
      setFieldErrors(getFieldErrors(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 text-xl font-bold">
            <span aria-hidden="true" className="h-5 w-5 rotate-12 rounded-md bg-amber-500" />
            EventHive
          </Link>
          <Link to="/login" className="text-sm font-medium text-stone-600 hover:text-stone-900">
            Already have an account? Log in
          </Link>
        </header>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Create your organization</h1>
          <p className="mt-2 text-sm text-stone-600">
            Set up an account to manage events and registrations.
          </p>

          {formError && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="text-sm font-medium text-stone-800">Organization name</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="organization"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Acme Events"
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="name-error" message={fieldErrors.name} />
              </div>

              <div>
                <label htmlFor="email" className="text-sm font-medium text-stone-800">Email</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="hello@acme.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="email-error" message={fieldErrors.email} />
              </div>

              <div>
                <label htmlFor="phone" className="text-sm font-medium text-stone-800">Phone</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="phone-error" message={fieldErrors.phone} />
              </div>

              <div>
                <label htmlFor="password" className="text-sm font-medium text-stone-800">Password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  className={inputClass}
                />
                <FieldError id="password-error" message={fieldErrors.password} />
              </div>
            </div>

            <div>
              <label htmlFor="logo" className="text-sm font-medium text-stone-800">Logo <span className="font-normal text-stone-500">(optional)</span></label>
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="Selected logo preview"
                    className="h-16 w-16 rounded-xl border border-stone-200 object-cover"
                  />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-xl border border-dashed border-stone-300 text-xs text-stone-400">
                    Logo
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <input
                    id="logo"
                    name="logo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLogoChange}
                    className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-md file:border-0 file:bg-stone-900 file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-stone-700"
                  />
                  <p className="mt-1 text-xs text-stone-500">JPG, PNG or WebP, up to 2 MB.</p>
                  <FieldError id="logo-error" message={fieldErrors.logo} />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="description" className="text-sm font-medium text-stone-800">Description <span className="font-normal text-stone-500">(optional)</span></label>
                <span className="text-xs text-stone-500">{form.description.length}/500</span>
              </div>
              <textarea
                id="description"
                name="description"
                rows={4}
                maxLength={500}
                value={form.description}
                onChange={handleChange}
                placeholder="Tell attendees what your organization does."
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={fieldErrors.description ? 'description-error' : undefined}
                className={inputClass}
              />
              <FieldError id="description-error" message={fieldErrors.description} />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Creating account…' : 'Create account'}
              </button>
              <Link to="/login" className="text-sm font-medium text-stone-600 hover:text-stone-900">
                I already have an account
              </Link>
            </div>
          </form>
        </section>
      </div>
    </main>
  )
}
