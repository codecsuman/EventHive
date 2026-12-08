import mongoose from 'mongoose'

export const EVENT_CATEGORIES = ['Conference', 'Workshop', 'Meetup', 'Hackathon', 'Webinar', 'Cultural', 'Sports', 'Other']
export const EVENT_STATUSES = ['draft', 'published', 'closed']
export const EVENT_MODES = ['online', 'offline']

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
      unique: true,
      sparse: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_document, returned) => {
        delete returned.__v
        return returned
      },
    },
  },
)

eventSchema.index({ org: 1, createdAt: -1 })

export const Event = mongoose.model('Event', eventSchema)
