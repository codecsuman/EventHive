import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { connectDatabase } from './config/db.js'
import { healthRouter } from './routes/health.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
app.use(cors({ origin: [env.CLIENT_URL] }))
app.use(express.json())
app.use('/api', healthRouter)
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }))
app.use(errorHandler)

await connectDatabase()
app.listen(env.PORT, () => {
  console.log(`EventHive API listening on port ${env.PORT} (${env.APP_ENV})`)
})
