import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError, getFieldErrors } from '../api/axios.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../hooks/useToast.js'

function validateForm(values) {
  const errors = {}

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  }

  return errors
}

function FieldError({ id, message }) {
  if (!message) return null
  return <p id={id} className="field-error">{message}</p>
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: undefined }))
    setFormError('')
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
      await login({ email: form.email.trim(), password: form.password })
      toast.success('Welcome back! You are signed in.')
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
      <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-card lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden overflow-hidden bg-stone-950 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-amber-500/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl"
          />

          <div className="relative">
            <Link to="/" className="inline-flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-black text-white">
                E
              </span>
              <span className="text-lg font-bold tracking-tight">EventHive</span>
            </Link>

            <h2 className="mt-14 max-w-sm text-3xl font-semibold leading-tight tracking-tight text-balance">
              Everything you need to run events people remember.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-stone-300">
              Build landing pages, collect registrations and manage every attendee from one place.
            </p>

            <ul className="mt-8 space-y-3 text-sm text-stone-200">
              {[
                'No-code landing page builder',
                'Dynamic registration forms',
                'Live capacity and participant management',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-400/20 text-emerald-300">
                    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-3 w-3">
                      <path
                        fillRule="evenodd"
                        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.79 6.8-6.79a1 1 0 0 1 1.4 0Z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-stone-500">Free registrations. No payment gateway needed.</p>
        </aside>

        <section className="p-6 sm:p-10">
          <header className="mb-8 flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 text-lg font-bold lg:hidden">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-sm font-black text-white">
                E
              </span>
              EventHive
            </Link>
            <Link
              to="/register"
              className="ml-auto text-sm font-medium text-stone-600 transition hover:text-stone-900"
            >
              Create an account
            </Link>
          </header>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back</h1>
          <p className="mt-2 text-sm text-stone-600">Log in to your organization account.</p>

          {formError && (
            <div role="alert" className="alert-error mt-5">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
              <label htmlFor="password" className="label">Password</label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Your password"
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

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full"
            >
              {submitting && (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
              )}
              {submitting ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            New to EventHive?{' '}
            <Link to="/register" className="font-semibold text-stone-900 underline-offset-4 hover:underline">
              Create an organization account
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
