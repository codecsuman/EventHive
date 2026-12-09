import { Router } from 'express'
import mongoose from 'mongoose'
import { env } from '../config/env.js'

export const healthRouter = Router()

healthRouter.get('/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    env: env.APP_ENV,
    database: connected ? 'connected' : 'disconnected',
  })
})
