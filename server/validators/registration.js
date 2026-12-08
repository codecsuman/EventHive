export function registrationError(status, message, fieldErrors) {
  return Object.assign(new Error(message), { status, fieldErrors })
}

const reserved = new Set(['__proto__', 'prototype', 'constructor', ...Object.getOwnPropertyNames(Object.prototype)])

export function safeFieldKey(key) {
  return /^[a-z0-9_]+$/.test(key) && !reserved.has(key)
}

export function validateSubmission(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(key => !['ticketCategoryId', 'answers'].includes(key))) {
    throw registrationError(400, 'Send a ticket category and your form answers.')
  }
  if (typeof body.ticketCategoryId !== 'string' || !/^[0-9a-f]{24}$/i.test(body.ticketCategoryId)) {
    throw registrationError(400, 'Choose a valid ticket category.', { category: 'Choose a valid ticket category.' })
  }
  if (!body.answers || typeof body.answers !== 'object' || Array.isArray(body.answers)) {
    throw registrationError(400, 'Form answers must be an object.')
  }
}

function parseAnswer(field, value) {
  if (field.type === 'checkbox') {
    if (!Array.isArray(value) || value.length > field.options.length ||
        new Set(value).size !== value.length || value.some(item => !field.options.includes(item))) {
      throw new Error('Choose from the available options.')
    }
    return value
  }
  if (field.type === 'number' && typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') throw new Error('Enter a valid value.')
  const text = value.trim()
  if (text.length > (field.type === 'textarea' ? 5000 : 500)) throw new Error('This answer is too long.')
  switch (field.type) {
    case 'email':
      if (text.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(text)) throw new Error('Enter one valid email address.')
      return text.toLowerCase()
    case 'phone':
      if (!/^\d{10,15}$/.test(text)) throw new Error('Enter 10 to 15 digits.')
      break
    case 'number':
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(text) || !Number.isFinite(Number(text))) throw new Error('Enter a valid number.')
      return Number(text)
    case 'date': {
      const date = new Date(text)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== text) throw new Error('Enter a valid calendar date.')
      break
    }
    case 'dropdown':
    case 'radio':
      if (!field.options.includes(text)) throw new Error('Choose from the available options.')
  }
  return text
}

export function validateAnswers(fields, input) {
  const allowed = new Set(fields.map(field => field.key))
  if (Object.keys(input).some(key => !safeFieldKey(key) || !allowed.has(key))) {
    throw registrationError(400, 'The form has changed. Refresh and check the fields.')
  }
  const errors = Object.create(null)
  const answers = Object.create(null)
  for (const field of fields) {
    if (!safeFieldKey(field.key)) throw registrationError(400, 'This form needs an organizer to update a field key.')
    const value = Object.hasOwn(input, field.key) ? input[field.key] : undefined
    if (value == null || (typeof value === 'string' && !value.trim()) || (field.type === 'checkbox' && Array.isArray(value) && !value.length)) {
      if (field.required) errors[field.key] = 'This field is required.'
      continue
    }
    try { answers[field.key] = parseAnswer(field, value) }
    catch (error) { errors[field.key] = error.message }
  }
  if (Object.keys(errors).length) throw registrationError(400, 'Check the highlighted answers.', errors)
  return answers
}
