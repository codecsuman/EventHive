export const EVENT_CATEGORIES = [
  'Conference',
  'Workshop',
  'Meetup',
  'Hackathon',
  'Webinar',
  'Cultural',
  'Sports',
  'Other',
]

export const EVENT_MODES = ['online', 'offline']
export const EVENT_STATUSES = ['draft', 'published', 'closed']

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d{10,15}$/
const URL_PATTERN = /^https?:\/\/\S+$/i

export function todayInputValue() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

export function toDateInput(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toISOString().slice(0, 10)
}

export function formatEventDate(value) {
  if (!value) return 'Date TBD'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date TBD'
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function validateImageFile(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Image must be a JPG, PNG or WebP file.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image must be 2 MB or smaller.'
  }
  return ''
}

export function buildInitialValues(event) {
  return {
    name: event?.name ?? '',
    description: event?.description ?? '',
    category: event?.category ?? '',
    date: toDateInput(event?.date),
    startTime: event?.startTime ?? '',
    endTime: event?.endTime ?? '',
    mode: event?.mode ?? 'offline',
    venue: event?.venue ?? '',
    meetingLink: event?.meetingLink ?? '',
    'organizer.name': event?.organizer?.name ?? '',
    'organizer.email': event?.organizer?.email ?? '',
    'organizer.phone': event?.organizer?.phone ?? '',
    'contact.email': event?.contact?.email ?? '',
    'contact.phone': event?.contact?.phone ?? '',
  }
}

export function validateStep(step, values, options = {}) {
  const { allowPastDate = false, bannerFile = null, logoFile = null } = options
  const errors = {}

  if (step === 1) {
    const name = values.name.trim()
    if (name.length < 3) errors.name = 'Event name must be at least 3 characters.'
    else if (name.length > 150) errors.name = 'Event name must be 150 characters or fewer.'

    const description = values.description.trim()
    if (!description) errors.description = 'Description is required.'
    else if (description.length > 5000) errors.description = 'Description must be 5000 characters or fewer.'

    if (!EVENT_CATEGORIES.includes(values.category)) errors.category = 'Choose a category.'

    if (!values.date) {
      errors.date = 'Date is required.'
    } else if (!allowPastDate && values.date < todayInputValue()) {
      errors.date = 'Event date cannot be in the past.'
    }

    if (!TIME_PATTERN.test(values.startTime)) {
      errors.startTime = 'Use HH:mm, for example 09:30.'
    }
    if (!TIME_PATTERN.test(values.endTime)) {
      errors.endTime = 'Use HH:mm, for example 17:30.'
    } else if (TIME_PATTERN.test(values.startTime) && values.endTime <= values.startTime) {
      errors.endTime = 'End time must be after start time.'
    }

    if (!EVENT_MODES.includes(values.mode)) errors.mode = 'Choose online or offline.'

    if (values.mode === 'offline' && !values.venue.trim()) {
      errors.venue = 'Venue is required for offline events.'
    }

    if (values.meetingLink.trim() && !URL_PATTERN.test(values.meetingLink.trim())) {
      errors.meetingLink = 'Enter a valid link starting with http:// or https://.'
    }
  }

  if (step === 2) {
    const organizerName = values['organizer.name'].trim()
    if (!organizerName) errors['organizer.name'] = 'Organizer name is required.'
    else if (organizerName.length < 2) errors['organizer.name'] = 'Organizer name must be at least 2 characters.'

    const organizerEmail = values['organizer.email'].trim()
    if (organizerEmail && !EMAIL_PATTERN.test(organizerEmail)) {
      errors['organizer.email'] = 'Enter a valid email address.'
    }

    const organizerPhone = values['organizer.phone'].trim()
    if (organizerPhone && !PHONE_PATTERN.test(organizerPhone)) {
      errors['organizer.phone'] = 'Phone must be 10 to 15 digits.'
    }

    const contactEmail = values['contact.email'].trim()
    if (!contactEmail) errors['contact.email'] = 'Contact email is required.'
    else if (!EMAIL_PATTERN.test(contactEmail)) errors['contact.email'] = 'Enter a valid email address.'

    const contactPhone = values['contact.phone'].trim()
    if (contactPhone && !PHONE_PATTERN.test(contactPhone)) {
      errors['contact.phone'] = 'Phone must be 10 to 15 digits.'
    }
  }

  if (step === 3) {
    if (bannerFile) {
      const message = validateImageFile(bannerFile)
      if (message) errors.banner = message
    }
    if (logoFile) {
      const message = validateImageFile(logoFile)
      if (message) errors.logo = message
    }
  }

  return errors
}

export function validateAllSteps(values, options = {}) {
  return {
    ...validateStep(1, values, options),
    ...validateStep(2, values, options),
    ...validateStep(3, values, options),
  }
}

export function stepForField(field) {
  if (field.startsWith('organizer.') || field.startsWith('contact.')) return 2
  if (field === 'banner' || field === 'logo') return 3
  return 1
}

export function firstStepWithErrors(errors) {
  const steps = Object.keys(errors).map(stepForField)
  return steps.length > 0 ? Math.min(...steps) : 4
}

export function buildEventFormData(values, bannerFile, logoFile) {
  const payload = new FormData()

  Object.entries(values).forEach(([key, value]) => {
    payload.append(key, value ?? '')
  })

  if (bannerFile) payload.append('banner', bannerFile)
  if (logoFile) payload.append('logo', logoFile)

  return payload
}
