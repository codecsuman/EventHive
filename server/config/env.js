import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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

// Persist the development key so restarting nodemon keeps local sessions valid.
function localSigningKey() {
  const file = new URL('../.env.local.auth', import.meta.url)
  if (!existsSync(file)) {
    try {
      writeFileSync(file, `JWT_SECRET=${randomBytes(48).toString('hex')}\n`, { flag: 'wx', mode: 0o600 })
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
    }
  }
  return dotenv.parse(readFileSync(file)).JWT_SECRET
}

if (appEnv === 'local') {
  values.JWT_SECRET ??= localSigningKey()
  values.JWT_EXPIRES_IN ??= '1d'
  values.CLIENT_URL ??= 'http://localhost:5173'
}

const required = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_URL']
if (appEnv !== 'local') required.push(
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM',
)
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
  SMTP_PORT: values.SMTP_PORT ? parsePort('SMTP_PORT') : undefined,
}
