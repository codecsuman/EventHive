import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api, getApiError, getFieldErrors } from '../../api/axios.js'
import DynamicForm from '../DynamicForm.jsx'
import {
  FIELD_TYPES,
  MAX_FORM_FIELDS,
  MAX_OPTIONS,
  fieldTypeLabel,
  isOptionType,
  serializeFormFields,
  slugifyKey,
  uniqueKey,
  validateFields,
} from '../../utils/formBuilder.js'
import { makeLocalId } from '../../utils/localId.js'

const inputClass =
  'mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200'

function emptyDraft() {
  return {
    label: '',
    type: 'text',
    required: false,
    placeholder: '',
    options: [],
  }
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="mt-1 text-sm text-red-700">{message}</p>
}

function FormBuilderSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div className="space-y-4">
        <div className="h-48 animate-pulse rounded-2xl bg-stone-200" />
        <div className="h-48 animate-pulse rounded-2xl bg-stone-200" />
      </div>
      <div className="h-96 animate-pulse rounded-2xl bg-stone-200" />
    </div>
  )
}

function OptionsEditor({ options = [], onChange, onAdd, onRemove, error }) {
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Options</p>
        <button
          type="button"
          onClick={onAdd}
          className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
        >
          Add option
        </button>
      </div>

      {options.length === 0 ? (
        <p className="mt-2 text-sm text-stone-500">Add at least 2 options.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {options.map((option, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                value={option}
                onChange={(event) => onChange(index, event.target.value)}
                placeholder={`Option ${index + 1}`}
                maxLength={100}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
              />
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="shrink-0 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <FieldError message={error} />
    </div>
  )
}

export default function FormBuilderTab() {
  const { event, setEvent } = useOutletContext()
  const [fields, setFields] = useState([])
  const [draft, setDraft] = useState(emptyDraft)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [success, setSuccess] = useState('')
  const [draftError, setDraftError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setLoadError('')

    api.get(`/events/${event._id}/form`)
      .then(({ data }) => {
        if (!active) return
        const nextFields = (data.formFields ?? [])
          .slice()
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
          .map((field, index) => ({
            ...field,
            tempId: field._id,
            label: field.label ?? '',
            placeholder: field.placeholder ?? '',
            options: field.options ?? [],
            required: Boolean(field.required),
            order: index,
          }))
        setFields(nextFields)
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

  function isLockedField(field) {
    return field.isDefault && (field.key === 'full_name' || field.key === 'email')
  }

  function lockedReason(field) {
    if (field.key === 'email') return 'The Email field is needed for confirmation emails and cannot be deleted.'
    return 'The Full Name field identifies the attendee and cannot be deleted.'
  }

  function updateField(tempId, patch) {
    setFields((current) => current.map((field) => (
      field.tempId === tempId ? { ...field, ...patch } : field
    )))
    setSuccess('')
  }

  function handleFieldLabelChange(field, value) {
    setFields((current) => {
      const otherKeys = new Set(
        current.filter((item) => item.tempId !== field.tempId).map((item) => item.key),
      )

      return current.map((item) => {
        if (item.tempId !== field.tempId) return item
        if (item._id) return { ...item, label: value }
        return { ...item, label: value, key: uniqueKey(slugifyKey(value), otherKeys) }
      })
    })
    setSuccess('')
  }

  function handleRequiredChange(field, checked) {
    if (isLockedField(field) && !checked) return
    updateField(field.tempId, { required: checked })
  }

  function removeField(field) {
    if (isLockedField(field)) return
    setFields((current) => current
      .filter((item) => item.tempId !== field.tempId)
      .map((item, index) => ({ ...item, order: index })))
    setSuccess('')
    setFormError('')
    setFieldErrors({})
  }

  function moveField(index, direction) {
    const target = index + direction
    if (target < 0 || target >= fields.length) return

    setFields((current) => {
      const next = [...current]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next.map((field, fieldIndex) => ({ ...field, order: fieldIndex }))
    })
    setSuccess('')
    setFormError('')
    setFieldErrors({})
  }

  function updateFieldOptions(field, options) {
    updateField(field.tempId, { options })
  }

  function addFieldOption(field) {
    updateFieldOptions(field, [...(field.options ?? []), ''])
  }

  function changeFieldOption(field, index, value) {
    updateFieldOptions(
      field,
      (field.options ?? []).map((option, optionIndex) => (optionIndex === index ? value : option)),
    )
  }

  function removeFieldOption(field, index) {
    updateFieldOptions(field, (field.options ?? []).filter((_option, optionIndex) => optionIndex !== index))
  }

  function handleDraftTypeChange(type) {
    setDraft((current) => ({
      ...current,
      type,
      options: isOptionType(type)
        ? (current.options.length >= 2 ? current.options : ['', ''])
        : [],
    }))
    setDraftError('')
  }

  function addDraftOption() {
    setDraft((current) => ({ ...current, options: [...current.options, ''] }))
  }

  function changeDraftOption(index, value) {
    setDraft((current) => ({
      ...current,
      options: current.options.map((option, optionIndex) => (optionIndex === index ? value : option)),
    }))
  }

  function removeDraftOption(index) {
    setDraft((current) => ({
      ...current,
      options: current.options.filter((_option, optionIndex) => optionIndex !== index),
    }))
  }

  function addField() {
    if (fields.length >= MAX_FORM_FIELDS) {
      setDraftError(`A form can have at most ${MAX_FORM_FIELDS} fields.`)
      return
    }

    const label = draft.label.trim()
    if (label.length < 2) {
      setDraftError('Field label must be at least 2 characters.')
      return
    }
    if (label.length > 100) {
      setDraftError('Field label must be 100 characters or fewer.')
      return
    }

    let options = []

    if (isOptionType(draft.type)) {
      options = draft.options.map((option) => option.trim())

      if (options.length < 2) {
        setDraftError('Add at least 2 options.')
        return
      }
      if (options.length > MAX_OPTIONS) {
        setDraftError(`Add at most ${MAX_OPTIONS} options.`)
        return
      }
      if (options.some((option) => !option)) {
        setDraftError('Options cannot be empty.')
        return
      }

      const normalizedOptions = options.map((option) => option.toLowerCase())
      if (new Set(normalizedOptions).size !== normalizedOptions.length) {
        setDraftError('Options must be unique.')
        return
      }
    }

    const usedKeys = new Set(fields.map((field) => field.key))
    const field = {
      tempId: makeLocalId('field'),
      label,
      key: uniqueKey(slugifyKey(label), usedKeys),
      type: draft.type,
      required: draft.required,
      placeholder: draft.placeholder.trim(),
      options,
      order: fields.length,
      isDefault: false,
    }

    setFields((current) => [...current, field])
    setDraft(emptyDraft())
    setDraftError('')
    setFormError('')
    setFieldErrors({})
    setSuccess('')
  }

  async function handleSave() {
    const validation = validateFields(fields)

    if (validation.formError || Object.keys(validation.fieldErrors).length > 0) {
      setFormError(validation.formError || 'Please fix the highlighted fields.')
      setFieldErrors(validation.fieldErrors)
      setSuccess('')
      return
    }

    setSaving(true)
    setFormError('')
    setFieldErrors({})
    setSuccess('')

    try {
      const { data } = await api.put(`/events/${event._id}/form`, {
        formFields: serializeFormFields(fields),
      })

      const nextFields = (data.formFields ?? [])
        .slice()
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        .map((field, index) => ({
          ...field,
          tempId: field._id,
          label: field.label ?? '',
          placeholder: field.placeholder ?? '',
          options: field.options ?? [],
          required: Boolean(field.required),
          order: index,
        }))

      setFields(nextFields)

      if (typeof setEvent === 'function') {
        setEvent((current) => ({ ...current, formFields: data.formFields }))
      }

      setSuccess('Registration form saved.')
    } catch (requestError) {
      setFieldErrors(getFieldErrors(requestError))
      setFormError(getApiError(requestError))
    } finally {
      setSaving(false)
    }
  }

  const generalError = fieldErrors.formFields || formError

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Registration form</h2>
          <p className="mt-1 text-sm text-stone-600">
            Choose what attendees answer. Full Name and Email stay required.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading || Boolean(loadError)}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? 'Saving…' : 'Save form'}
        </button>
      </div>

      {generalError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {generalError}
        </div>
      )}

      {success && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {success}
        </div>
      )}

      {loading ? (
        <FormBuilderSkeleton />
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
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold tracking-tight">Fields</h3>
                  <p className="mt-1 text-sm text-stone-600">
                    {fields.length} of {MAX_FORM_FIELDS} fields
                  </p>
                </div>
              </div>

              {fields.length === 0 ? (
                <p className="mt-5 rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-600">
                  No fields yet. Add your first field below.
                </p>
              ) : (
                <div className="mt-5 space-y-4">
                  {fields.map((field, index) => {
                    const locked = isLockedField(field)
                    const requiredLocked = locked

                    return (
                      <div key={field.tempId} className="rounded-xl border border-stone-200 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-1 items-start gap-3">
                            <span className="mt-2 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-600">
                              {index + 1}
                            </span>
                            <div className="min-w-0 flex-1">
                              <label htmlFor={`field-label-${field.tempId}`} className="text-sm font-medium text-stone-800">
                                Label
                              </label>
                              <input
                                id={`field-label-${field.tempId}`}
                                type="text"
                                maxLength={100}
                                value={field.label}
                                onChange={(changeEvent) => handleFieldLabelChange(field, changeEvent.target.value)}
                                className={inputClass}
                              />
                              <FieldError message={fieldErrors[`formFields.${index}.label`]} />

                              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                                <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 font-medium text-stone-700">
                                  {fieldTypeLabel(field.type)}
                                </span>
                                {field.isDefault && (
                                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                                    Default
                                  </span>
                                )}
                                <span>
                                  Key: <code className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-700">{field.key}</code>
                                </span>
                              </div>
                              <FieldError message={fieldErrors[`formFields.${index}.key`]} />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveField(index, -1)}
                              disabled={index === 0}
                              title="Move up"
                              aria-label={`Move ${field.label} up`}
                              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              onClick={() => moveField(index, 1)}
                              disabled={index === fields.length - 1}
                              title="Move down"
                              aria-label={`Move ${field.label} down`}
                              className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-sm text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              ↓
                            </button>
                            <button
                              type="button"
                              onClick={() => removeField(field)}
                              disabled={locked}
                              title={locked ? lockedReason(field) : 'Remove field'}
                              className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <div>
                            <label htmlFor={`field-placeholder-${field.tempId}`} className="text-sm font-medium text-stone-800">
                              Placeholder <span className="font-normal text-stone-500">(optional)</span>
                            </label>
                            <input
                              id={`field-placeholder-${field.tempId}`}
                              type="text"
                              maxLength={200}
                              value={field.placeholder}
                              onChange={(changeEvent) => updateField(field.tempId, { placeholder: changeEvent.target.value })}
                              placeholder="Hint shown inside the field"
                              className={inputClass}
                            />
                            <FieldError message={fieldErrors[`formFields.${index}.placeholder`]} />
                          </div>

                          <div className="flex items-end pb-1">
                            <label
                              className="flex items-center gap-2 text-sm text-stone-700"
                              title={requiredLocked ? lockedReason(field) : undefined}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(field.required)}
                                disabled={requiredLocked}
                                onChange={(changeEvent) => handleRequiredChange(field, changeEvent.target.checked)}
                                className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500 disabled:cursor-not-allowed"
                              />
                              Required
                            </label>
                          </div>
                        </div>

                        {isOptionType(field.type) && (
                          <OptionsEditor
                            options={field.options ?? []}
                            onChange={(optionIndex, value) => changeFieldOption(field, optionIndex, value)}
                            onAdd={() => addFieldOption(field)}
                            onRemove={(optionIndex) => removeFieldOption(field, optionIndex)}
                            error={fieldErrors[`formFields.${index}.options`]}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="text-lg font-semibold tracking-tight">Add a field</h3>
              <p className="mt-1 text-sm text-stone-600">
                The answer key is generated automatically from the label.
              </p>

              {draftError && (
                <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {draftError}
                </p>
              )}

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="new-field-type" className="text-sm font-medium text-stone-800">Type</label>
                  <select
                    id="new-field-type"
                    value={draft.type}
                    onChange={(changeEvent) => handleDraftTypeChange(changeEvent.target.value)}
                    className={inputClass}
                  >
                    {FIELD_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-field-label" className="text-sm font-medium text-stone-800">Label</label>
                  <input
                    id="new-field-label"
                    type="text"
                    maxLength={100}
                    value={draft.label}
                    onChange={(changeEvent) => {
                      setDraft((current) => ({ ...current, label: changeEvent.target.value }))
                      setDraftError('')
                    }}
                    placeholder="For example, College"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="new-field-placeholder" className="text-sm font-medium text-stone-800">
                    Placeholder <span className="font-normal text-stone-500">(optional)</span>
                  </label>
                  <input
                    id="new-field-placeholder"
                    type="text"
                    maxLength={200}
                    value={draft.placeholder}
                    onChange={(changeEvent) => setDraft((current) => ({ ...current, placeholder: changeEvent.target.value }))}
                    placeholder="Hint shown inside the field"
                    className={inputClass}
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      checked={draft.required}
                      onChange={(changeEvent) => setDraft((current) => ({ ...current, required: changeEvent.target.checked }))}
                      className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
                    />
                    Required
                  </label>
                </div>
              </div>

              {isOptionType(draft.type) && (
                <OptionsEditor
                  options={draft.options}
                  onChange={changeDraftOption}
                  onAdd={addDraftOption}
                  onRemove={removeDraftOption}
                />
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={addField}
                  className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700"
                >
                  Add field
                </button>
              </div>
            </section>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving…' : 'Save form'}
              </button>
            </div>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold tracking-tight">Form preview</h3>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                  Live
                </span>
              </div>
              <p className="mt-1 text-sm text-stone-600">
                This is how the public registration form will look.
              </p>

              <div className="mt-5 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <DynamicForm fields={fields} disabled idPrefix="preview" />
              </div>

              <button
                type="button"
                disabled
                className="mt-4 w-full rounded-lg bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white opacity-60"
              >
                Register (preview)
              </button>
            </section>
          </aside>
        </div>
      )}
    </section>
  )
}
