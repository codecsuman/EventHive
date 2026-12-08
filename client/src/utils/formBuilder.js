export const FIELD_TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
]

export const OPTION_TYPES = new Set(['dropdown', 'radio', 'checkbox'])
export const MAX_FORM_FIELDS = 25
export const MAX_OPTIONS = 20

export function isOptionType(type) {
  return OPTION_TYPES.has(type)
}

export function fieldTypeLabel(type) {
  return FIELD_TYPES.find((item) => item.value === type)?.label ?? type
}

export function slugifyKey(value) {
  const base = String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50)

  return base || 'field'
}

export function uniqueKey(base, usedKeys) {
  let key = base
  let suffix = 2

  while (usedKeys.has(key)) {
    key = `${base}_${suffix}`
    suffix += 1
  }

  return key
}

export function serializeFormFields(fields) {
  return fields.map((field, index) => ({
    ...(field._id ? { _id: field._id } : {}),
    label: field.label.trim(),
    key: field.key,
    type: field.type,
    required: Boolean(field.required),
    placeholder: field.placeholder?.trim() ?? '',
    options: isOptionType(field.type)
      ? (field.options ?? []).map((option) => option.trim())
      : [],
    order: index,
  }))
}

export function validateFields(fields) {
  const fieldErrors = {}
  let formError = ''

  if (fields.length === 0) formError = 'Add at least one field.'
  else if (fields.length > MAX_FORM_FIELDS) {
    formError = `A form can have at most ${MAX_FORM_FIELDS} fields.`
  }

  const usedKeys = new Set()

  fields.forEach((field, index) => {
    const label = field.label.trim()
    if (label.length < 2) {
      fieldErrors[`formFields.${index}.label`] = 'Label must be at least 2 characters.'
    } else if (label.length > 100) {
      fieldErrors[`formFields.${index}.label`] = 'Label must be 100 characters or fewer.'
    }

    const key = field.key?.trim().toLowerCase() ?? ''
    if (!/^[a-z0-9_]+$/.test(key)) {
      fieldErrors[`formFields.${index}.key`] = 'Key can only contain lowercase letters, numbers and underscores.'
    } else if (usedKeys.has(key)) {
      fieldErrors[`formFields.${index}.key`] = `Duplicate field key "${key}".`
    }
    usedKeys.add(key)

    if (isOptionType(field.type)) {
      const options = (field.options ?? []).map((option) => option.trim())
      const seenOptions = new Set()
      const duplicates = []

      for (const option of options) {
        const normalized = option.toLowerCase()
        if (seenOptions.has(normalized)) duplicates.push(option)
        seenOptions.add(normalized)
      }

      if (options.length < 2) {
        fieldErrors[`formFields.${index}.options`] = `"${label || 'This field'}" needs at least 2 options.`
      } else if (options.length > MAX_OPTIONS) {
        fieldErrors[`formFields.${index}.options`] = `"${label || 'This field'}" can have at most ${MAX_OPTIONS} options.`
      } else if (options.some((option) => !option)) {
        fieldErrors[`formFields.${index}.options`] = 'Options cannot be empty.'
      } else if (duplicates.length > 0) {
        fieldErrors[`formFields.${index}.options`] = 'Options must be unique.'
      }
    } else if ((field.options ?? []).length > 0) {
      fieldErrors[`formFields.${index}.options`] = 'Options are only allowed for dropdown, radio and checkbox fields.'
    }
  })

  const emailField = fields.find((field) => field.key === 'email')
  const fullNameField = fields.find((field) => field.key === 'full_name')

  if (!emailField) formError = 'The default Email field cannot be deleted.'
  else if (!emailField.required) formError = 'The Email field must stay required.'
  else if (!fullNameField) formError = 'The default Full Name field cannot be deleted.'
  else if (!fullNameField.required) formError = 'The Full Name field must stay required.'

  return { formError, fieldErrors }
}
