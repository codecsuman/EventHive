import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { getPublicEvent } from '../controllers/publicEventController.js'
import { registerParticipant } from '../controllers/registrationController.js'

export const publicRouter = Router()

const publicLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again in a minute.' },
})

publicRouter.get('/events/:slug', publicLimiter, getPublicEvent)
publicRouter.post('/events/:slug/register', rateLimit({
  windowMs: 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Too many registration attempts. Try again in a minute.' },
}), registerParticipant)
