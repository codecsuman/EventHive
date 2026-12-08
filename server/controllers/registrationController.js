import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { Event } from '../models/Event.js'
import { Registration } from '../models/Registration.js'
import { sendConfirmation } from '../services/emailService.js'
import { publicEventUrl } from '../utils/publicUrl.js'
import { getRegistrationState } from '../utils/registrationState.js'
import { registrationError, validateAnswers, validateSubmission } from '../validators/registration.js'

const stateMessages = {
  closed: 'Registration is closed.', not_started: 'Registration has not opened.',
  ended: 'Registration has ended.', sold_out: 'This event is sold out.',
}

async function reserveSeat(slug, body, session) {
  const event = await Event.findOne({ slug, status: { $in: ['published', 'closed'] } }).session(session)
  if (!event) throw registrationError(404, 'Event unavailable.')
  const category = event.ticketCategories.id(body.ticketCategoryId)
  if (!category) throw registrationError(400, 'Unknown ticket category.', { category: 'Choose a ticket for this event.' })
  const answers = validateAnswers(event.formFields, body.answers)
  if (await Registration.exists({ event: event._id, email: answers.email }).session(session)) {
    throw registrationError(409, 'This email is already registered for this event.', { email: 'Already registered.' })
  }

  // Every booking writes this same event document. A competing write causes
  // MongoDB to retry the entire transaction, including this capacity check.
  const total = await Registration.countDocuments({ event: event._id }).session(session)
  const availability = getRegistrationState(event, total)
  if (availability.state !== 'open') throw registrationError(409, stateMessages[availability.state])
  if (!category.isActive || category.sold >= category.quantity) throw registrationError(409, 'This ticket is unavailable.')
  const reserved = await Event.updateOne({
    _id: event._id, status: 'published',
    $or: [{ maxRegistrations: null }, { maxRegistrations: { $gt: total } }],
    ticketCategories: { $elemMatch: { _id: category._id, isActive: true, sold: { $lt: category.quantity } } },
  }, { $inc: { 'ticketCategories.$.sold': 1, __v: 1 } }, { session })
  if (!reserved.modifiedCount) throw registrationError(409, 'Availability changed. Choose an available ticket.')

  const registrationId = `EH-${new Date().getUTCFullYear()}-${randomBytes(5).toString('hex').toUpperCase()}`
  const [registration] = await Registration.create([{
    event: event._id, org: event.org, registrationId,
    fullName: answers.full_name, email: answers.email, phone: answers.phone,
    ticketCategoryId: category._id, ticketCategoryName: category.name, answers,
    fieldSnapshot: event.formFields.map(({ key, label, type }) => ({ key, label, type })),
  }], { session })

  const receipt = {
    slug, registrationId, fullName: registration.fullName, eventName: event.name,
    ticketCategoryName: category.name,
    schedule: `${event.date.toISOString().slice(0, 10)} · ${event.startTime}–${event.endTime} UTC`,
    location: event.mode === 'online' ? event.meetingLink || 'Online' : event.venue,
    contact: [event.contact.email, event.contact.phone].filter(Boolean).join(' · '),
    url: publicEventUrl(slug),
  }
  return { registration, receipt }
}

async function createBooking(slug, body) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await mongoose.connection.transaction(session => reserveSeat(slug, body, session))
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.email) throw registrationError(409, 'This email is already registered for this event.', { email: 'Already registered.' })
      if (error.code !== 11000 || !error.keyPattern?.registrationId || attempt >= 3) throw error
    }
  }
}

export async function registerParticipant(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')
    validateSubmission(req.body)
    const { registration, receipt } = await createBooking(req.params.slug, req.body)
    let emailStatus = 'sent'
    try {
      await sendConfirmation(registration.email, receipt)
    } catch {
      emailStatus = 'failed'
      console.warn('Registration confirmation email could not be delivered.')
    }
    try {
      await Registration.updateOne({ _id: registration._id }, { $set: { emailStatus } })
    } catch {
      console.warn('Could not persist registration email status.')
    }
    res.status(201).json({ ...receipt, emailStatus })
  } catch (error) { next(error) }
}
