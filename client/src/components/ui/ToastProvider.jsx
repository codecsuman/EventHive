import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react'

export const ToastContext = createContext(null)

const MAX_TOASTS = 3
const DEFAULT_DURATION = 4000
const ERROR_DURATION = 6000

const TOAST_TYPES = {
  success: {
    role: 'status',
    duration: DEFAULT_DURATION,
    container: 'border-emerald-200/80',
    accent: 'bg-emerald-500',
    iconWrap: 'bg-emerald-100 text-emerald-700',
    label: 'Success',
    labelClass: 'text-emerald-700',
  },
  error: {
    role: 'alert',
    duration: ERROR_DURATION,
    container: 'border-red-200/80',
    accent: 'bg-red-500',
    iconWrap: 'bg-red-100 text-red-700',
    label: 'Error',
    labelClass: 'text-red-700',
  },
  warning: {
    role: 'alert',
    duration: DEFAULT_DURATION,
    container: 'border-amber-200/80',
    accent: 'bg-amber-500',
    iconWrap: 'bg-amber-100 text-amber-800',
    label: 'Warning',
    labelClass: 'text-amber-800',
  },
  info: {
    role: 'status',
    duration: DEFAULT_DURATION,
    container: 'border-sky-200/80',
    accent: 'bg-sky-500',
    iconWrap: 'bg-sky-100 text-sky-700',
    label: 'Notice',
    labelClass: 'text-sky-700',
  },
}

const ICONS = {
  success: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.79 6.8-6.79a1 1 0 0 1 1.4 0Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  error: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
      <path
        fillRule="evenodd"
        d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm.75 4.25a.75.75 0 0 0-1.5 0v4a.75.75 0 0 0 1.5 0v-4ZM10 13.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
      <path
        fillRule="evenodd"
        d="M8.9 2.7a1.25 1.25 0 0 1 2.2 0l7 12.3a1.25 1.25 0 0 1-1.1 1.9H3a1.25 1.25 0 0 1-1.1-1.9l7-12.3ZM10 6.9a.75.75 0 0 0-.75.75v3.5a.75.75 0 0 0 1.5 0v-3.5A.75.75 0 0 0 10 6.9Zm0 7.8a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  info: (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
      <path
        fillRule="evenodd"
        d="M10 2.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Zm0 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm-.75 4a.75.75 0 0 0 0 1.5h.25v3h-.25a.75.75 0 0 0 0 1.5h2a.75.75 0 0 0 0-1.5h-.25v-3.75a.75.75 0 0 0-.75-.75h-1Z"
        clipRule="evenodd"
      />
    </svg>
  ),
}

let toastCounter = 0

function ToastItem({ toast, onDismiss }) {
  const type = TOAST_TYPES[toast.type] ?? TOAST_TYPES.info
  const timerRef = useRef(null)
  const remainingRef = useRef(type.duration)
  const startedAtRef = useRef(Date.now())
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    startedAtRef.current = Date.now()
    timerRef.current = window.setTimeout(() => onDismiss(toast.id), remainingRef.current)

    return () => window.clearTimeout(timerRef.current)
  }, [toast.id, onDismiss])

  function pauseTimer() {
    if (paused) return
    window.clearTimeout(timerRef.current)
    remainingRef.current = Math.max(
      0,
      remainingRef.current - (Date.now() - startedAtRef.current),
    )
    setPaused(true)
  }

  function resumeTimer() {
    if (!paused) return
    startedAtRef.current = Date.now()
    timerRef.current = window.setTimeout(() => onDismiss(toast.id), remainingRef.current)
    setPaused(false)
  }

  return (
    <div
      role={type.role}
      aria-atomic="true"
      onMouseEnter={pauseTimer}
      onMouseLeave={resumeTimer}
      onFocus={pauseTimer}
      onBlur={resumeTimer}
      className={`group pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl border bg-white/95 shadow-toast backdrop-blur animate-toast-in ${type.container}`}
    >
      <div className="flex items-start gap-3 p-4 pr-3">
        <span className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full ${type.iconWrap}`}>
          {ICONS[toast.type] ?? ICONS.info}
        </span>

        <div className="min-w-0 flex-1">
          <p className={`text-xs font-semibold uppercase tracking-wide ${type.labelClass}`}>
            {type.label}
          </p>
          <p className="mt-0.5 break-words text-sm leading-5 text-stone-700">{toast.message}</p>
        </div>

        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-stone-400 transition duration-150 hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className="h-4 w-4">
            <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
          </svg>
        </button>
      </div>

      <span
        aria-hidden="true"
        className={`absolute inset-x-0 bottom-0 h-0.5 origin-left animate-toast-progress opacity-70 group-hover:[animation-play-state:paused] ${type.accent}`}
        style={{ animationDuration: `${type.duration}ms` }}
      />
    </div>
  )
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback((type, message) => {
    const text = String(message ?? '').trim()
    if (!text) return null

    toastCounter += 1
    const id = toastCounter
    setToasts((current) => [...current, { id, type, message: text }].slice(-MAX_TOASTS))
    return id
  }, [])

  const value = useMemo(() => ({
    success: (message) => push('success', message),
    error: (message) => push('error', message),
    warning: (message) => push('warning', message),
    info: (message) => push('info', message),
    dismiss,
  }), [push, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-3 px-4 pt-4 sm:inset-x-auto sm:right-6 sm:top-6 sm:items-end sm:px-0 sm:pt-0"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export default ToastProvider
