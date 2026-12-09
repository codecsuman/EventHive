import { Router } from 'express'
import {
  createEvent,
  deleteEvent,
  getEvent,
  listEvents,
  updateEvent,
} from '../controllers/eventController.js'
import {
  getEventForm,
  getEventTickets,
  updateEventForm,
  updateEventTickets,
} from '../controllers/eventSettingsController.js'
import { getEventPage, updateEventPage } from '../controllers/landingPageController.js'
import {
  exportEventParticipants,
  getEventStats,
  listEventParticipants,
} from '../controllers/participantController.js'
import {
  closeEvent,
  publishEvent,
  reopenEvent,
  unpublishEvent,
} from '../controllers/publishController.js'
import { protect } from '../middleware/authMiddleware.js'
import { loadOwnedEvent } from '../middleware/loadOwnedEvent.js'
import { normalizeEventBody } from '../middleware/normalizeEventBody.js'
import { validate } from '../middleware/validate.js'
import { uploadImageFields } from '../utils/upload.js'
import { createEventSchema, updateEventSchema } from '../validators/eventSchemas.js'
import { formSettingsSchema, ticketSettingsSchema } from '../validators/eventSettingsSchemas.js'
import { pageSettingsSchema } from '../validators/landingPageSchemas.js'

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

eventRouter.get('/:id/page', loadOwnedEvent, getEventPage)
eventRouter.put('/:id/page', loadOwnedEvent, validate(pageSettingsSchema), updateEventPage)

eventRouter.post('/:id/publish', loadOwnedEvent, publishEvent)
eventRouter.post('/:id/unpublish', loadOwnedEvent, unpublishEvent)
eventRouter.post('/:id/close', loadOwnedEvent, closeEvent)
eventRouter.post('/:id/reopen', loadOwnedEvent, reopenEvent)

eventRouter.get('/:id/tickets', loadOwnedEvent, getEventTickets)
eventRouter.put('/:id/tickets', loadOwnedEvent, validate(ticketSettingsSchema), updateEventTickets)

eventRouter.get('/:id/form', loadOwnedEvent, getEventForm)
eventRouter.put('/:id/form', loadOwnedEvent, validate(formSettingsSchema), updateEventForm)

eventRouter.get('/:id/stats', loadOwnedEvent, getEventStats)
eventRouter.get('/:id/participants/export', loadOwnedEvent, exportEventParticipants)
eventRouter.get('/:id/participants', loadOwnedEvent, listEventParticipants)

eventRouter.get('/:id', getEvent)

eventRouter.put(
  '/:id',
  uploadImageFields(['banner', 'logo']),
  normalizeEventBody,
  validate(updateEventSchema),
  updateEvent,
)

eventRouter.delete('/:id', deleteEvent)
