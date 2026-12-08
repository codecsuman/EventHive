import { readFileSync } from 'node:fs'
import dotenv from 'dotenv'

const appEnv = process.env.APP_ENV ?? 'local'
if (!['local', 'demo', 'production'].includes(appEnv)) {
  throw new Error('APP_ENV must be local, demo or production.')
}

const filename = `.env.${appEnv}`
let values
try {
  values = dotenv.parse(readFileSync(new URL(`../${filename}`, import.meta.url)))
} catch {
  throw new Error(`Cannot read server/${filename}. Copy server/.env.example and configure it.`)
}

const required = [
  'PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_URL',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM',
]
const missing = required.filter(key => !values[key]?.trim())
if (missing.length) {
  throw new Error(`Missing in server/${filename}: ${missing.join(', ')}`)
}

function parsePort(key) {
  const port = Number(values[key])
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${key} in server/${filename} must be a port between 1 and 65535.`)
  }
  return port
}

export const env = {
  ...values,
  APP_ENV: appEnv,
  PORT: parsePort('PORT'),
  SMTP_PORT: parsePort('SMTP_PORT'),
}
