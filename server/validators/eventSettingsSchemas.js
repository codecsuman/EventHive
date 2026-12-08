import { z } from 'zod'
import { FORM_FIELD_TYPES } from '../models/Event.js'
import { parseDateValue } from '../utils/dates.js'

const optionalDate = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) return null
    return parseDateValue(value) ?? value
  },
  z.date({ error: 'Enter a valid date.' }).nullable().optional(),
)

const optionalCount = z.preprocess(
  (value) => {
    if (value === '' || value === null || value === undefined) return undefined
    return typeof value === 'number' ? value : Number(value)
  },
  z
    .number({ error: 'Enter a valid number.' })
    .int('Enter a whole number.')
    .min(1, 'Must be at least 1.')
    .optional(),
)

const requiredQuantity = z.preprocess(
  (value) => (typeof value === 'number' ? value : Number(value)),
  z
    .number({ error: 'Quantity is required.' })
    .int('Quantity must be a whole number.')
    .min(1, 'Quantity must be at least 1.'),
)

function preprocessBoolean(value) {
  if (value === 'true' || value === '1' || value === 1) return true
  if (value === 'false' || value === '0' || value === 0) return false
  return value
}

const booleanValue = z.preprocess(
  preprocessBoolean,
  z.boolean({ error: 'Choose true or false.' }).default(true),
)

const optionalBooleanValue = z.preprocess(
  preprocessBoolean,
  z.boolean({ error: 'Choose true or false.' }).default(false),
)

const ticketCategorySchema = z.object({
  _id: z.string().trim().optional(),
  name: z
    .string({ error: 'Ticket name is required.' })
    .trim()
    .min(2, 'Ticket name must be at least 2 characters.')
    .max(50, 'Ticket name must be 50 characters or fewer.'),
  description: z
    .string()
    .trim()
    .max(200, 'Description must be 200 characters or fewer.')
    .optional()
    .default(''),
  quantity: requiredQuantity,
  isActive: booleanValue,
})

export const ticketSettingsSchema = z.object({
  registrationStart: optionalDate,
  registrationEnd: optionalDate,
  maxRegistrations: optionalCount,
  ticketCategories: z
    .array(ticketCategorySchema)
    .min(1, 'At least one ticket category is required.'),
})

const formFieldSchema = z.object({
  _id: z.string().trim().optional(),
  label: z
    .string({ error: 'Field label is required.' })
    .trim()
    .min(2, 'Field label must be at least 2 characters.')
    .max(100, 'Field label must be 100 characters or fewer.'),
  key: z.string().trim().optional(),
  type: z.enum(FORM_FIELD_TYPES, { error: 'Choose a valid field type.' }),
  required: optionalBooleanValue,
  placeholder: z
    .string()
    .trim()
    .max(200, 'Placeholder must be 200 characters or fewer.')
    .optional()
    .default(''),
  options: z.array(z.string()).optional().default([]),
})

export const formSettingsSchema = z.object({
  formFields: z
    .array(formFieldSchema)
    .max(25, 'A form can have at most 25 fields.'),
})
