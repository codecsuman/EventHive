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
app.use(helmet())
app.use(cors({ origin: [env.CLIENT_URL] }))
app.use(express.json({ limit: '1mb' }))
app.use('/api', healthRouter)
app.use('/api/auth', authRouter)
app.use('/api/events', eventRouter)
app.use('/api/dashboard', dashboardRouter)
app.use('/api/public', publicRouter)
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use(errorHandler)

await connectDatabase()
app.listen(env.PORT, () => {
  console.log(`EventHive API listening on port ${env.PORT} (${env.APP_ENV})`)
})
