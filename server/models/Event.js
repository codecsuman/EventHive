import mongoose from 'mongoose'
import {
  DEFAULT_THEME,
  THEME_BUTTON_STYLES,
  THEME_FONTS,
  THEME_PAGE_MODES,
  THEME_TEMPLATES,
} from '../utils/themeDefaults.js'

export const EVENT_CATEGORIES = ['Conference', 'Workshop', 'Meetup', 'Hackathon', 'Webinar', 'Cultural', 'Sports', 'Other']
export const EVENT_STATUSES = ['draft', 'published', 'closed']
export const EVENT_MODES = ['online', 'offline']
export const FORM_FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date']
export const PAGE_SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact']

const organizerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const contactSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: '' },
  },
  { _id: false },
)

const ticketCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 50,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 200,
    default: '',
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  sold: {
    type: Number,
    default: 0,
    min: 0,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
})

const formFieldSchema = new mongoose.Schema({
  label: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100,
  },
  key: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: /^[a-z0-9_]+$/,
  },
  type: {
    type: String,
    required: true,
    enum: FORM_FIELD_TYPES,
  },
  required: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    trim: true,
    default: '',
  },
  options: {
    type: [String],
    default: [],
  },
  order: {
    type: Number,
    default: 0,
  },
  isDefault: {
    type: Boolean,
    default: false,
  },
})

const pageContentSchema = new mongoose.Schema(
  {
    heroHeading: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    heroSubheading: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    highlights: {
      type: [String],
      default: [],
    },
    ctaText: {
      type: String,
      trim: true,
      maxlength: 40,
      default: 'Register Now',
    },
  },
  { _id: false },
)

const themeSchema = new mongoose.Schema(
  {
    template: {
      type: String,
      enum: THEME_TEMPLATES,
      default: DEFAULT_THEME.template,
    },
    primaryColor: {
      type: String,
      default: DEFAULT_THEME.primaryColor,
      match: /^#[0-9A-Fa-f]{6}$/,
    },
    fontFamily: {
      type: String,
      enum: THEME_FONTS,
      default: DEFAULT_THEME.fontFamily,
    },
    pageMode: {
      type: String,
      enum: THEME_PAGE_MODES,
      default: DEFAULT_THEME.pageMode,
    },
    buttonStyle: {
      type: String,
      enum: THEME_BUTTON_STYLES,
      default: DEFAULT_THEME.buttonStyle,
    },
  },
  { _id: false },
)

const pageSectionSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: PAGE_SECTION_TYPES,
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
  },
  content: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  visible: {
    type: Boolean,
    default: true,
  },
  order: {
    type: Number,
    default: 0,
  },
})

const eventSchema = new mongoose.Schema(
  {
    org: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      enum: EVENT_CATEGORIES,
    },
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
      trim: true,
    },
    endTime: {
      type: String,
      required: true,
      trim: true,
    },
    mode: {
      type: String,
      required: true,
      enum: EVENT_MODES,
    },
    venue: {
      type: String,
      trim: true,
      default: '',
    },
    meetingLink: {
      type: String,
      trim: true,
      default: '',
    },
    organizer: {
      type: organizerSchema,
      required: true,
    },
    contact: {
      type: contactSchema,
      required: true,
    },
    banner: {
      type: String,
      default: '',
    },
    logo: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: EVENT_STATUSES,
      default: 'draft',
    },
    slug: {
      type: String,
      trim: true,
    },
    registrationStart: {
      type: Date,
      default: undefined,
    },
    registrationEnd: {
      type: Date,
      default: undefined,
    },
    maxRegistrations: {
      type: Number,
      min: 1,
    },
    ticketCategories: {
      type: [ticketCategorySchema],
      default: [],
    },
    formFields: {
      type: [formFieldSchema],
      default: [],
    },
    pageContent: {
      type: pageContentSchema,
      default: () => ({}),
    },
    sections: {
      type: [pageSectionSchema],
      default: [],
    },
    theme: {
      type: themeSchema,
      default: () => ({ ...DEFAULT_THEME }),
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
    toJSON: {
      transform: (_document, returned) => {
        delete returned.__v
        return returned
      },
    },
  },
)

eventSchema.index({ org: 1, createdAt: -1 })
eventSchema.index({ slug: 1 }, { unique: true, sparse: true })

export const Event = mongoose.model('Event', eventSchema)
