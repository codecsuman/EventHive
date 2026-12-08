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
    answers: {
      type: Object,
      default: {},
    },
  },
  { timestamps: true },
)

registrationSchema.index({ org: 1, createdAt: -1 })

export const Registration = mongoose.model('Registration', registrationSchema)
