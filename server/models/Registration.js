import mongoose from 'mongoose'

const registrationSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    org: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    registrationId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    ticketCategory: {
      type: String,
      trim: true,
      default: '',
    },
    ticketCategoryId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketCategoryName: { type: String, required: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    fieldSnapshot: [new mongoose.Schema({ key: String, label: String, type: { type: String } }, { _id: false })],
    emailStatus: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
    answers: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true },
)

registrationSchema.index({ org: 1, createdAt: -1 })
registrationSchema.index({ event: 1, email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } })
registrationSchema.index({ org: 1, event: 1, ticketCategoryId: 1, createdAt: -1 })

export const Registration = mongoose.model('Registration', registrationSchema)
