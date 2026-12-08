import { Router } from 'express'
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from '../controllers/eventController.js'
import { protect } from '../middleware/authMiddleware.js'
import { normalizeEventBody } from '../middleware/normalizeEventBody.js'
import { validate } from '../middleware/validate.js'
import { uploadImageFields } from '../utils/upload.js'
import { createEventSchema, updateEventSchema } from '../validators/eventSchemas.js'

export const eventRouter = Router()

eventRouter.use(protect)

eventRouter.post(
  '/',
  uploadImageFields(['banner', 'logo']),
  normalizeEventBody,
  validate(createEventSchema),
  createEvent,
)

eventRouter.get('/', listEvents)

eventRouter.get('/:id', getEvent)

eventRouter.put(
  '/:id',
  uploadImageFields(['banner', 'logo']),
  normalizeEventBody,
  validate(updateEventSchema),
  updateEvent,
)

eventRouter.delete('/:id', deleteEvent)
