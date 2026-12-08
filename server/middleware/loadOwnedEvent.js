import mongoose from 'mongoose'
import { Event } from '../models/Event.js'

export async function loadOwnedEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const event = await Event.findOne({ _id: req.params.id, org: req.org._id })
    if (!event) return res.status(404).json({ error: 'Event not found' })

    req.event = event
    next()
  } catch (error) {
    next(error)
  }
}
