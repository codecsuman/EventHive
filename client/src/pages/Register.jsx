import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError, getFieldErrors } from '../api/axios.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../hooks/useToast.js'

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  description: '',
}

const MAX_LOGO_BYTES = 2 * 1024 * 1024
const ALLOWED_LOGO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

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
  return <p id={id} className="field-error">{message}</p>
}

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(INITIAL_FORM)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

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
      toast.warning('Logo must be a JPG, PNG or WebP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_LOGO_BYTES) {
      setLogoFile(null)
      setFieldErrors((current) => ({ ...current, logo: 'Logo must be 2 MB or smaller.' }))
      toast.warning('Logo must be 2 MB or smaller.')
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
      toast.warning('Please fix the highlighted fields.')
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
      toast.success('Organization created. Welcome to EventHive!')
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = getApiError(error)
      setFormError(message)
      setFieldErrors(getFieldErrors(error))
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-3xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 text-xl font-bold">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-black text-white">
              E
            </span>
            EventHive
          </Link>
          <Link
            to="/login"
            className="text-sm font-medium text-stone-600 transition hover:text-stone-900"
          >
            Already have an account? Log in
          </Link>
        </header>

        <section className="card overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-amber-500 to-stone-900" />

          <div className="p-6 sm:p-8">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Create your organization</h1>
            <p className="mt-2 text-sm text-stone-600">
              Set up an account to manage events and registrations.
            </p>

            {formError && (
              <div role="alert" className="alert-error mt-5">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="name" className="label">Organization name</label>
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
                    className="input mt-1.5"
                  />
                  <FieldError id="name-error" message={fieldErrors.name} />
                </div>

                <div>
                  <label htmlFor="email" className="label">Email</label>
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
                    className="input mt-1.5"
                  />
                  <FieldError id="email-error" message={fieldErrors.email} />
                </div>

                <div>
                  <label htmlFor="phone" className="label">Phone</label>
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
                    className="input mt-1.5"
                  />
                  <FieldError id="phone-error" message={fieldErrors.phone} />
                </div>

                <div>
                  <label htmlFor="password" className="label">Password</label>
                  <div className="relative mt-1.5">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder="At least 8 characters"
                      aria-invalid={Boolean(fieldErrors.password)}
                      aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                      className="input pr-16"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs font-semibold text-stone-500 transition hover:bg-stone-100 hover:text-stone-800"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <FieldError id="password-error" message={fieldErrors.password} />
                </div>
              </div>

              <div>
                <label htmlFor="logo" className="label">
                  Logo <span className="font-normal text-stone-500">(optional)</span>
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-4">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Selected logo preview"
                      className="h-16 w-16 rounded-xl border border-stone-200 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="grid h-16 w-16 place-items-center rounded-xl border border-dashed border-stone-300 bg-white text-xs font-medium text-stone-400">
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
                      className="block w-full text-sm text-stone-600 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-900 file:px-3.5 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-stone-800"
                    />
                    <p className="mt-1.5 text-xs text-stone-500">JPG, PNG or WebP, up to 2 MB.</p>
                    <FieldError id="logo-error" message={fieldErrors.logo} />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="description" className="label">
                    Description <span className="font-normal text-stone-500">(optional)</span>
                  </label>
                  <span className="text-xs font-medium text-stone-500">{form.description.length}/500</span>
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
                  className="input mt-1.5 resize-y"
                />
                <FieldError id="description-error" message={fieldErrors.description} />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                >
                  {submitting && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                    />
                  )}
                  {submitting ? 'Creating account…' : 'Create account'}
                </button>
                <Link
                  to="/login"
                  className="text-sm font-medium text-stone-600 transition hover:text-stone-900"
                >
                  I already have an account
                </Link>
              </div>
            </form>
          </div>
        </section>
      </div>
    </main>
  )
}
