import { z } from 'zod'
import { EVENT_CATEGORIES, EVENT_MODES, EVENT_STATUSES } from '../models/Event.js'
import { parseDateValue, startOfToday } from '../utils/dates.js'

export { EVENT_CATEGORIES, EVENT_MODES, EVENT_STATUSES }

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d{10,15}$/
const URL_PATTERN = /^https?:\/\/\S+$/i

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .default('')
  .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address.')

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine((value) => value === '' || PHONE_PATTERN.test(value), 'Phone must be 10 to 15 digits.')

const dateField = z.preprocess(parseDateValue, z.date({ error: 'Enter a valid date.' }))

function makeEventSchema({ allowPastDate = false } = {}) {
  const date = allowPastDate
    ? dateField
    : dateField.refine((value) => value >= startOfToday(), 'Event date cannot be in the past.')

  return z
    .object({
      name: z
        .string({ error: 'Event name is required.' })
        .trim()
        .min(3, 'Event name must be at least 3 characters.')
        .max(150, 'Event name must be 150 characters or fewer.'),
      description: z
        .string({ error: 'Description is required.' })
        .trim()
        .min(1, 'Description is required.')
        .max(5000, 'Description must be 5000 characters or fewer.'),
      category: z.enum(EVENT_CATEGORIES, { error: 'Choose a valid category.' }),
      date,
      startTime: z
        .string({ error: 'Start time is required.' })
        .trim()
        .regex(TIME_PATTERN, 'Use HH:mm format, for example 09:30.'),
      endTime: z
        .string({ error: 'End time is required.' })
        .trim()
        .regex(TIME_PATTERN, 'Use HH:mm format, for example 17:30.'),
      mode: z.enum(EVENT_MODES, { error: 'Choose online or offline.' }),
      venue: z.string().trim().optional().default(''),
      meetingLink: z
        .string()
        .trim()
        .optional()
        .default('')
        .refine(
          (value) => value === '' || URL_PATTERN.test(value),
          'Enter a valid meeting link starting with http:// or https://.',
        ),
      organizer: z.object({
        name: z
          .string({ error: 'Organizer name is required.' })
          .trim()
          .min(2, 'Organizer name must be at least 2 characters.')
          .max(100, 'Organizer name must be 100 characters or fewer.'),
        email: optionalEmail,
        phone: optionalPhone,
      }),
      contact: z.object({
        email: z
          .string({ error: 'Contact email is required.' })
          .trim()
          .toLowerCase()
          .email('Enter a valid contact email.'),
        phone: optionalPhone,
      }),
    })
    .superRefine((data, ctx) => {
      if (data.endTime <= data.startTime) {
        ctx.addIssue({
          code: 'custom',
          path: ['endTime'],
          message: 'End time must be after start time.',
        })
      }

      if (data.mode === 'offline' && !data.venue) {
        ctx.addIssue({
          code: 'custom',
          path: ['venue'],
          message: 'Venue is required for offline events.',
        })
      }
    })
}

export const createEventSchema = makeEventSchema()
export const updateEventSchema = makeEventSchema({ allowPastDate: true })
