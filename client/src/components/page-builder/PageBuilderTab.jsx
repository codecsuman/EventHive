import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { api, getApiError, getFieldErrors } from '../../api/axios.js'
import {
  MAX_PAGE_SECTIONS,
  PAGE_SECTION_TYPES,
  createSection,
  defaultPageContent,
  normalizePageData,
  normalizeSectionOrder,
  sectionTypeLabel,
  serializePageData,
} from '../../utils/pageBuilder.js'
import { isValidHexColor, normalizeTheme } from '../../utils/theme.js'
import LandingPage from '../landing/LandingPage.jsx'
import PageHeroEditor from './PageHeroEditor.jsx'
import SectionCard from './SectionCard.jsx'
import ThemeEditor from './ThemeEditor.jsx'

export default function PageBuilderTab() {
  const { event, setEvent } = useOutletContext()
  const navigate = useNavigate()

  const [pageContent, setPageContent] = useState(() => defaultPageContent(event))
  const [sections, setSections] = useState([])
  const [theme, setTheme] = useState(() => normalizeTheme(event.theme))
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [success, setSuccess] = useState('')
  const [isDirty, setIsDirty] = useState(false)
  const [expandedId, setExpandedId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')
    setFormError('')
    setFieldErrors({})
    setSuccess('')

    api.get(`/events/${event._id}/page`)
      .then(({ data }) => {
        if (!active) return
        const normalized = normalizePageData(data, event)
        setPageContent(normalized.pageContent)
        setSections(normalized.sections)
        setTheme(normalized.theme)
        setExpandedId(normalized.sections[0]?.tempId ?? null)
        setIsDirty(false)
      })
      .catch((error) => {
        if (active) setLoadError(getApiError(error))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [event._id, reloadKey])

  useEffect(() => {
    if (!isDirty) return undefined

    function handleBeforeUnload(beforeUnloadEvent) {
      beforeUnloadEvent.preventDefault()
      beforeUnloadEvent.returnValue = ''
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    if (!isDirty) return undefined

    function handleLinkClick(clickEvent) {
      if (
        clickEvent.defaultPrevented
        || clickEvent.button !== 0
        || clickEvent.metaKey
        || clickEvent.ctrlKey
        || clickEvent.shiftKey
        || clickEvent.altKey
      ) {
        return
      }

      const anchor = clickEvent.target.closest?.('a')
      if (!anchor) return

      const href = anchor.getAttribute('href')
      if (!href || href.startsWith('#') || !href.startsWith('/')) return
      if (anchor.target && anchor.target !== '_self') return

      clickEvent.preventDefault()
      clickEvent.stopPropagation()

      if (window.confirm('You have unsaved changes. Leave this page?')) {
        setIsDirty(false)
        navigate(href)
      }
    }

    document.addEventListener('click', handleLinkClick, true)
    return () => document.removeEventListener('click', handleLinkClick, true)
  }, [isDirty, navigate])

  const usedTypes = useMemo(() => new Set(sections.map((section) => section.type)), [sections])
  const availableTypes = PAGE_SECTION_TYPES.filter((item) => !usedTypes.has(item.value))
  const themeError = Object.entries(fieldErrors)
    .find(([key]) => key.startsWith('theme.'))?.[1]
  const summaryError = fieldErrors.sections
    || fieldErrors.pageContent
    || themeError
    || fieldErrors.form
    || formError

  function markDirty() {
    setIsDirty(true)
    setSuccess('')
  }

  function updatePageContent(patch) {
    setPageContent((current) => ({ ...current, ...patch }))
    markDirty()
  }

  function updateTheme(patch) {
    setTheme(patch)
    setFieldErrors((current) => {
      const next = { ...current }
      Object.keys(next).forEach((key) => {
        if (key.startsWith('theme.')) delete next[key]
      })
      return next
    })
    markDirty()
  }

  function updateSection(tempId, patch) {
    setSections((current) => current.map((section) => (
      section.tempId === tempId ? { ...section, ...patch } : section
    )))
    markDirty()
  }

  function moveSection(index, direction) {
    setSections((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return normalizeSectionOrder(next)
    })
    setFieldErrors({})
    markDirty()
  }

  function removeSection(section) {
    const label = sectionTypeLabel(section.type)
    if (!window.confirm(`Remove the "${label}" section?`)) return

    setSections((current) => normalizeSectionOrder(
      current.filter((item) => item.tempId !== section.tempId),
    ))
    if (expandedId === section.tempId) setExpandedId(null)
    setFieldErrors({})
    markDirty()
  }

  function addSection(type) {
    if (!type || sections.length >= MAX_PAGE_SECTIONS) return
    if (sections.some((section) => section.type === type)) return

    const newSection = createSection(type, event, sections.length)
    setSections((current) => normalizeSectionOrder([...current, newSection]))
    setExpandedId(newSection.tempId)
    setFieldErrors({})
    markDirty()

    window.setTimeout(() => {
      document.getElementById(`section-title-${newSection.tempId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
    }, 0)
  }

  async function handleSave() {
    setFormError('')
    setFieldErrors({})
    setSuccess('')

    if (!isValidHexColor(theme.primaryColor)) {
      setFieldErrors({ 'theme.primaryColor': 'Choose a colour in #RRGGBB format.' })
      setFormError('Please fix the highlighted fields.')
      return
    }

    setSaving(true)
    const expandedIndex = sections.findIndex((section) => section.tempId === expandedId)

    try {
      const payload = serializePageData(pageContent, sections, theme)
      const { data } = await api.put(`/events/${event._id}/page`, payload)
      const normalized = normalizePageData(data, event)

      setPageContent(normalized.pageContent)
      setSections(normalized.sections)
      setTheme(normalized.theme)
      setExpandedId(
        normalized.sections[expandedIndex]?.tempId
        ?? normalized.sections[0]?.tempId
        ?? null,
      )
      setIsDirty(false)
      setSuccess('Landing page saved.')
      if (setEvent) {
        setEvent((current) => (
          current
            ? {
                ...current,
                pageContent: data.pageContent,
                sections: data.sections,
                theme: data.theme,
              }
            : current
        ))
      }
    } catch (requestError) {
      const errors = getFieldErrors(requestError)
      setFieldErrors(errors)
      setFormError(getApiError(requestError))

      const firstSectionError = Object.keys(errors).find((key) => key.startsWith('sections.'))
      if (firstSectionError) {
        const index = Number.parseInt(firstSectionError.split('.')[1], 10)
        const target = sections[index]
        if (target) setExpandedId(target.tempId)
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
          <div className="h-72 animate-pulse rounded-2xl bg-stone-200" />
        </div>
        <div className="h-[36rem] animate-pulse rounded-2xl bg-stone-200" />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-800">{loadError}</p>
        <button
          type="button"
          onClick={() => setReloadKey((current) => current + 1)}
          className="mt-4 rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
        >
          Try again
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-stone-900">Landing page</h2>
            {isDirty && (
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="mt-1 max-w-2xl text-sm text-stone-600">
            Build the public event page with reusable sections. The preview updates as you type.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save page'}
        </button>
      </div>

      <div aria-live="polite">
        {summaryError && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {summaryError}
          </div>
        )}
        {success && !summaryError && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
            {success}
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="min-w-0 space-y-4">
          <PageHeroEditor
            pageContent={pageContent}
            onChange={updatePageContent}
            errors={fieldErrors}
            event={event}
          />

          <ThemeEditor theme={theme} onChange={updateTheme} errors={fieldErrors} />

          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-stone-900">Sections</h2>
                <p className="mt-1 text-sm text-stone-500">
                  {sections.length} of {MAX_PAGE_SECTIONS} sections
                </p>
              </div>

              <div>
                <label htmlFor="add-section-type" className="sr-only">
                  Add section
                </label>
                <select
                  id="add-section-type"
                  value=""
                  disabled={availableTypes.length === 0 || sections.length >= MAX_PAGE_SECTIONS}
                  onChange={(changeEvent) => addSection(changeEvent.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm outline-none transition focus:border-amber-500 focus:ring-2 focus:ring-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <option value="">
                    {availableTypes.length === 0 ? 'All section types added' : 'Add section…'}
                  </option>
                  {availableTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {sections.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center">
                  <p className="text-sm font-medium text-stone-700">No sections yet</p>
                  <p className="mt-1 text-sm text-stone-500">
                    Add an About, Schedule or FAQs section to start building the page.
                  </p>
                </div>
              ) : (
                sections.map((section, index) => (
                  <SectionCard
                    key={section.tempId}
                    section={section}
                    index={index}
                    total={sections.length}
                    expanded={expandedId === section.tempId}
                    onToggle={() => setExpandedId((current) => (
                      current === section.tempId ? null : section.tempId
                    ))}
                    onUpdate={(patch) => updateSection(section.tempId, patch)}
                    onMove={(direction) => moveSection(index, direction)}
                    onRemove={() => removeSection(section)}
                    errors={fieldErrors}
                  />
                ))
              )}
            </div>

            {availableTypes.length === 0 && (
              <p className="mt-3 text-xs text-stone-500">
                All 7 section types are already on the page. Remove one to add it again.
              </p>
            )}
          </section>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save page'}
            </button>
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
              <h3 className="text-sm font-semibold text-stone-900">Live preview</h3>
              <span className="text-xs text-stone-500">Updates as you type</span>
            </div>
            <div id="landing-preview" className="max-h-[70vh] overflow-y-auto bg-stone-100">
              <LandingPage
                event={event}
                pageContent={pageContent}
                sections={sections}
                theme={theme}
                preview
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
