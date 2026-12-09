import { z } from 'zod'
import { PAGE_SECTION_TYPES } from '../models/Event.js'
import { SECTION_TITLES } from '../utils/landingPageDefaults.js'
import { stripHtml } from '../utils/sanitizeText.js'
import {
  THEME_BUTTON_STYLES,
  THEME_FONTS,
  THEME_PAGE_MODES,
  THEME_TEMPLATES,
} from '../utils/themeDefaults.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\d{10,15}$/
const HTTP_LINK_PATTERN = /^https?:\/\//i

function cleanText(max, defaultValue = '') {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === null) return defaultValue
      if (typeof value !== 'string') return value
      return stripHtml(value)
    },
    z.string().trim().max(max, `Must be ${max} characters or fewer.`),
  )
}

function cleanEmail() {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === null) return ''
      if (typeof value !== 'string') return value
      return stripHtml(value)
    },
    z
      .string()
      .trim()
      .toLowerCase()
      .max(254, 'Email is too long.')
      .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address.'),
  )
}

function cleanPhone() {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === null) return ''
      if (typeof value !== 'string') return value
      return stripHtml(value)
    },
    z
      .string()
      .trim()
      .max(30, 'Phone is too long.')
      .refine((value) => value === '' || PHONE_PATTERN.test(value), 'Phone must be 10 to 15 digits.'),
  )
}

function cleanUrl(max = 2048) {
  return z.preprocess(
    (value) => {
      if (value === undefined || value === null) return ''
      if (typeof value !== 'string') return value
      return stripHtml(value)
    },
    z
      .string()
      .trim()
      .max(max, 'Link is too long.')
      .refine(
        (value) => value === '' || HTTP_LINK_PATTERN.test(value),
        'Link must start with http:// or https://.',
      )
      .refine((value) => {
        if (!value) return true
        try {
          const url = new URL(value)
          return url.protocol === 'http:' || url.protocol === 'https:'
        } catch {
          return false
        }
      }, 'Enter a valid link.'),
  )
}

const booleanValue = z.preprocess(
  (value) => {
    if (value === 'true' || value === '1' || value === 1) return true
    if (value === 'false' || value === '0' || value === 0) return false
    return value
  },
  z.boolean({ error: 'Choose true or false.' }).default(true),
)

const aboutContentSchema = z.object({
  text: cleanText(5000),
}).strict()

const scheduleItemSchema = z.object({
  time: cleanText(50),
  title: cleanText(150),
  description: cleanText(1000),
}).strict()

const scheduleContentSchema = z.object({
  items: z
    .array(scheduleItemSchema)
    .max(30, 'A schedule can have at most 30 items.')
    .default([]),
}).strict()

const speakerItemSchema = z.object({
  name: cleanText(100),
  role: cleanText(100),
  bio: cleanText(1000),
  photo: cleanUrl(),
}).strict()

const speakersContentSchema = z.object({
  items: z
    .array(speakerItemSchema)
    .max(30, 'A speakers section can have at most 30 people.')
    .default([]),
}).strict()

const sponsorItemSchema = z.object({
  name: cleanText(100),
  logo: cleanUrl(),
  link: cleanUrl(),
}).strict()

const sponsorsContentSchema = z.object({
  items: z
    .array(sponsorItemSchema)
    .max(30, 'A sponsors section can have at most 30 sponsors.')
    .default([]),
}).strict()

const venueContentSchema = z.object({
  address: cleanText(300),
  mapLink: cleanUrl(),
  notes: cleanText(2000),
}).strict()

const faqItemSchema = z.object({
  question: cleanText(300),
  answer: cleanText(2000),
}).strict()

const faqsContentSchema = z.object({
  items: z
    .array(faqItemSchema)
    .max(20, 'An FAQs section can have at most 20 questions.')
    .default([]),
}).strict()

const contactContentSchema = z.object({
  email: cleanEmail(),
  phone: cleanPhone(),
  note: cleanText(2000),
}).strict()

const CONTENT_SCHEMAS = {
  about: aboutContentSchema,
  schedule: scheduleContentSchema,
  speakers: speakersContentSchema,
  sponsors: sponsorsContentSchema,
  venue: venueContentSchema,
  faqs: faqsContentSchema,
  contact: contactContentSchema,
}

function sectionSchemaFor(type) {
  return z.object({
    _id: z.string().trim().optional(),
    type: z.literal(type),
    title: cleanText(100, SECTION_TITLES[type]),
    content: CONTENT_SCHEMAS[type],
    visible: booleanValue,
    order: z.number().optional(),
  }).strict()
}

const sectionSchema = z.discriminatedUnion(
  'type',
  PAGE_SECTION_TYPES.map((type) => sectionSchemaFor(type)),
)

const themeSchema = z.object({
  template: z.enum(THEME_TEMPLATES, { error: 'Choose a valid page template.' }),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Choose a colour in #RRGGBB format.'),
  fontFamily: z.enum(THEME_FONTS, { error: 'Choose a valid font.' }),
  pageMode: z.enum(THEME_PAGE_MODES, { error: 'Choose light or dark mode.' }),
  buttonStyle: z.enum(THEME_BUTTON_STYLES, { error: 'Choose a valid button style.' }),
}).strict()

export const pageSettingsSchema = z.object({
  pageContent: z.object({
    heroHeading: cleanText(150),
    heroSubheading: cleanText(300),
    highlights: z
      .array(cleanText(100))
      .max(6, 'A page can have at most 6 highlights.')
      .default([]),
    ctaText: cleanText(40, 'Register Now'),
  }).strict(),
  sections: z
    .array(sectionSchema)
    .max(7, 'A page can have at most 7 sections.'),
  theme: themeSchema.optional(),
}).strict()
