import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { env } from './config/env.js'
import { connectDatabase } from './config/db.js'
import { healthRouter } from './routes/health.js'
import { authRouter } from './routes/authRoutes.js'
import { eventRouter } from './routes/eventRoutes.js'
import { dashboardRouter } from './routes/dashboardRoutes.js'
import { publicRouter } from './routes/publicRoutes.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

if (env.TRUST_PROXY !== false) {
  app.set('trust proxy', env.TRUST_PROXY)
}

app.use(helmet())

const allowedOrigins = new Set(env.CORS_ORIGINS)
app.use(cors({
  origin(origin, callback) {
    if (!origin) return callback(null, true)
    const normalized = origin.trim().replace(/\/+$/, '')
    return callback(null, allowedOrigins.has(normalized))
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'],
  optionsSuccessStatus: 204,
}))

app.use(express.json({ limit: '1mb' }))
app.use('/api', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/events', eventRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/public', publicRouter)
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use(errorHandler)

async function start() {
  console.log(`CORS origins: ${env.CORS_ORIGINS.join(', ')}`)

  try {
    await connectDatabase()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }

  const port = Number(process.env.PORT) || env.PORT
  const server = app.listen(port, () => {
    console.log(`EventHive API listening on port ${port} (${env.APP_ENV})`)
  })

  server.on('error', error => {
    console.error(`HTTP server failed to start: ${error.message}`)
    process.exitCode = 1
  })
}

start()
