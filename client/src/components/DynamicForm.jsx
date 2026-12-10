const inputClass =
  'input mt-1.5'

function inputType(type) {
  if (type === 'email') return 'email'
  if (type === 'phone') return 'tel'
  if (type === 'number') return 'number'
  if (type === 'date') return 'date'
  return 'text'
}

export default function DynamicForm({
  fields = [],
  values = {},
  onChange,
  disabled = false,
  errors = {},
  idPrefix = 'dynamic-field',
}) {
  const orderedFields = [...fields].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

  function change(key, value) {
    if (onChange) onChange(key, value)
  }

  if (orderedFields.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-6 text-center text-sm text-stone-500">
        No form fields yet.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      {orderedFields.map((field) => {
        const inputId = `${idPrefix}-${field.key}`
        const error = errors[field.key]
        const describedBy = error ? `${inputId}-error` : undefined
        const current = values[field.key]
        const isGroup = field.type === 'radio' || field.type === 'checkbox'
        const LabelTag = isGroup ? 'p' : 'label'

        return (
          <div key={field._id || field.key}>
            <LabelTag htmlFor={isGroup ? undefined : inputId} className="label">
              {field.label}
              {field.required && <span className="ml-0.5 text-red-600">*</span>}
            </LabelTag>

            {field.type === 'textarea' && (
              <textarea
                id={inputId}
                rows={3}
                value={current ?? ''}
                onChange={(event) => change(field.key, event.target.value)}
                placeholder={field.placeholder}
                disabled={disabled}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}

            {field.type === 'dropdown' && (
              <select
                id={inputId}
                value={current ?? ''}
                onChange={(event) => change(field.key, event.target.value)}
                disabled={disabled}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={inputClass}
              >
                <option value="">{field.placeholder || 'Choose an option'}</option>
                {(field.options ?? []).map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            )}

            {field.type === 'radio' && (
              <div className="mt-2 space-y-2" role="radiogroup" aria-describedby={describedBy}>
                {(field.options ?? []).map((option) => {
                  const checked = current === option
                  return (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition duration-150 ${
                        checked
                          ? 'border-amber-300 bg-amber-50/70 text-stone-900 shadow-sm'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`${idPrefix}-${field.key}`}
                        value={option}
                        checked={checked}
                        onChange={() => change(field.key, option)}
                        disabled={disabled}
                        className="h-4 w-4 border-stone-300 text-amber-600 focus:ring-amber-500 disabled:cursor-not-allowed"
                      />
                      <span>{option}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {field.type === 'checkbox' && (
              <div className="mt-2 space-y-2" aria-describedby={describedBy}>
                {(field.options ?? []).map((option) => {
                  const selected = Array.isArray(current) ? current : []
                  const checked = selected.includes(option)
                  return (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition duration-150 ${
                        checked
                          ? 'border-amber-300 bg-amber-50/70 text-stone-900 shadow-sm'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50'
                      } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
                    >
                      <input
                        type="checkbox"
                        value={option}
                        checked={checked}
                        onChange={(event) => {
                          const next = event.target.checked
                            ? [...selected, option]
                            : selected.filter((value) => value !== option)
                          change(field.key, next)
                        }}
                        disabled={disabled}
                        className="h-4 w-4 rounded border-stone-300 text-amber-600 focus:ring-amber-500 disabled:cursor-not-allowed"
                      />
                      <span>{option}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {!['textarea', 'dropdown', 'radio', 'checkbox'].includes(field.type) && (
              <input
                id={inputId}
                type={inputType(field.type)}
                value={current ?? ''}
                onChange={(event) => change(field.key, event.target.value)}
                placeholder={field.placeholder}
                disabled={disabled}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={inputClass}
              />
            )}

            {field.placeholder && ['radio', 'checkbox'].includes(field.type) && (
              <p className="mt-1 text-xs text-stone-500">{field.placeholder}</p>
            )}

            {error && (
              <p id={`${inputId}-error`} className="field-error">
                {error}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}
