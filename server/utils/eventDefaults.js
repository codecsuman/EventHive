export const DEFAULT_FORM_FIELDS = [
  {
    label: 'Full Name',
    key: 'full_name',
    type: 'text',
    required: true,
    placeholder: 'Your full name',
    options: [],
    order: 0,
    isDefault: true,
  },
  {
    label: 'Email',
    key: 'email',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    options: [],
    order: 1,
    isDefault: true,
  },
  {
    label: 'Phone',
    key: 'phone',
    type: 'phone',
    required: true,
    placeholder: '9876543210',
    options: [],
    order: 2,
    isDefault: true,
  },
]

export const DEFAULT_TICKET_CATEGORY = {
  name: 'General',
  description: '',
  quantity: 100,
  sold: 0,
  isActive: true,
}

const LOCKED_DEFAULT_KEYS = new Set(['full_name', 'email'])

function cloneField(field) {
  return { ...field, options: [...(field.options ?? [])] }
}

function toPlainField(field) {
  return field?.toObject ? field.toObject() : { ...field }
}

export function defaultFormFields() {
  return DEFAULT_FORM_FIELDS.map(cloneField)
}

export function defaultTicketCategories() {
  return [{ ...DEFAULT_TICKET_CATEGORY }]
}

/**
 * New events get all three defaults. Older events or events edited by an
 * earlier phase are repaired safely: locked name/email fields and a ticket
 * category are added when missing, without re-adding a deliberately removed
 * phone field.
 */
export function ensureEventDefaults(event) {
  const existingFields = (event.formFields ?? []).map(toPlainField)
  const existingKeys = new Set(existingFields.map((field) => field.key))

  const missingDefaults = existingFields.length === 0
    ? DEFAULT_FORM_FIELDS.map(cloneField)
    : DEFAULT_FORM_FIELDS
        .filter((field) => LOCKED_DEFAULT_KEYS.has(field.key) && !existingKeys.has(field.key))
        .map(cloneField)

  let changed = false

  if (missingDefaults.length > 0) {
    event.formFields = [...missingDefaults, ...existingFields].map((field, index) => ({
      ...field,
      order: index,
    }))
    changed = true
  }

  if (!event.ticketCategories || event.ticketCategories.length === 0) {
    event.ticketCategories = defaultTicketCategories()
    changed = true
  }

  return changed
}
