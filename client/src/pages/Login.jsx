import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiError, getFieldErrors } from '../api/axios.js'
import { useAuth } from '../context/AuthContext.jsx'

const inputClass = 'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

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
  return <p id={id} className="mt-1 text-sm text-red-700">{message}</p>
}

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
      return
    }

    setFieldErrors({})
    setSubmitting(true)

    try {
      await login({ email: form.email.trim(), password: form.password })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(getApiError(error))
      setFieldErrors(getFieldErrors(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-stone-50 px-4 py-10 sm:px-6 sm:py-16">
      <div className="m-auto w-full max-w-md">
        <header className="mb-8 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3 text-xl font-bold">
            <span aria-hidden="true" className="h-5 w-5 rotate-12 rounded-md bg-amber-500" />
            EventHive
          </Link>
          <Link to="/register" className="text-sm font-medium text-stone-600 hover:text-stone-900">
            Create an account
          </Link>
        </header>

        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back</h1>
          <p className="mt-2 text-sm text-stone-600">Log in to your organization account.</p>

          {formError && (
            <div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
              <label htmlFor="password" className="text-sm font-medium text-stone-800">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Your password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                className={inputClass}
              />
              <FieldError id="password-error" message={fieldErrors.password} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Logging in…' : 'Log in'}
            </button>
          </form>
        </section>

        <p className="mt-6 text-center text-sm text-stone-600">
          New to EventHive?{' '}
          <Link to="/register" className="font-medium text-stone-900 underline-offset-2 hover:underline">
            Create an organization account
          </Link>
        </p>
      </div>
    </main>
  )
}
