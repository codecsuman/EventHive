import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import dotenv from 'dotenv'

const appEnv = process.env.APP_ENV ?? 'local'
if (!['local', 'demo', 'production'].includes(appEnv)) {
  throw new Error('APP_ENV must be local, demo or production.')
}

const filename = `.env.${appEnv}`
let fileValues
try {
  fileValues = dotenv.parse(readFileSync(new URL(`../${filename}`, import.meta.url)))
} catch {
  throw new Error(`Cannot read server/${filename}. Copy server/.env.example and configure it.`)
}

// Values already present in the shell environment win over the file, so a
// deployment platform can inject configuration without being overwritten.
const overrideKeys = [
  'PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_URL',
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM',
  'MONGO_SERVER_SELECTION_TIMEOUT_MS', 'MONGO_CONNECT_TIMEOUT_MS', 'DNS_SERVERS',
]
const values = { ...fileValues }
for (const key of new Set([...Object.keys(fileValues), ...overrideKeys])) {
  if (process.env[key] !== undefined) values[key] = process.env[key]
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

const DEFAULT_SERVER_SELECTION_TIMEOUT_MS = 10_000
const DEFAULT_CONNECT_TIMEOUT_MS = 10_000

function optionalPositiveInteger(key, fallback) {
  const raw = values[key]
  if (raw === undefined || String(raw).trim() === '') return fallback
  const parsed = Number(raw)
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${key} in server/${filename} must be a positive integer number of milliseconds.`)
  }
  return parsed
}

export const env = {
  ...values,
  APP_ENV: appEnv,
  ENV_FILE: filename,
  PORT: parsePort('PORT'),
  SMTP_PORT: values.SMTP_PORT ? parsePort('SMTP_PORT') : undefined,
  MONGO_SERVER_SELECTION_TIMEOUT_MS: optionalPositiveInteger('MONGO_SERVER_SELECTION_TIMEOUT_MS', DEFAULT_SERVER_SELECTION_TIMEOUT_MS),
  MONGO_CONNECT_TIMEOUT_MS: optionalPositiveInteger('MONGO_CONNECT_TIMEOUT_MS', DEFAULT_CONNECT_TIMEOUT_MS),
  DNS_SERVERS: values.DNS_SERVERS?.trim() || undefined,
}

// Make the resolved settings available through process.env as well. Existing
// shell variables are never replaced by values from the environment file.
for (const [key, value] of Object.entries(env)) {
  if (key !== 'APP_ENV' && key !== 'ENV_FILE' && process.env[key] === undefined && value !== undefined) {
    process.env[key] = String(value)
  }
}
process.env.APP_ENV = appEnv
