import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import dotenv from 'dotenv'

const appEnv = process.env.APP_ENV
  ?? (process.env.NODE_ENV === 'production' ? 'production' : 'local')
if (!['local', 'demo', 'production'].includes(appEnv)) {
  throw new Error('APP_ENV must be local, demo or production.')
}

// Load an optional generic .env first, then the mode-specific file. Hosting
// platforms normally inject variables directly, so a file is not required
// when the process environment already has every setting.
const envFiles = ['.env', `.env.${appEnv}`]
const fileValues = {}
const loadedFiles = []

for (const filename of envFiles) {
  const file = new URL(`../${filename}`, import.meta.url)
  if (!existsSync(file)) continue

  try {
    Object.assign(fileValues, dotenv.parse(readFileSync(file)))
    loadedFiles.push(`server/${filename}`)
  } catch {
    throw new Error(`Cannot read server/${filename}. Fix its permissions or remove it.`)
  }
}

// Values already present in the shell environment win over the file, so a
// deployment platform can inject configuration without being overwritten.
const overrideKeys = [
  'PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_URL', 'CORS_ORIGINS',
  'TRUST_PROXY', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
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
}

const required = ['PORT', 'MONGO_URI', 'JWT_SECRET', 'JWT_EXPIRES_IN', 'CLIENT_URL']
if (appEnv !== 'local') required.push(
  'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET',
  'SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM',
)
const missing = required.filter(key => !values[key]?.trim())
if (missing.length) {
  const location = loadedFiles.length ? loadedFiles.join(' and ') : 'the process environment'
  throw new Error(`Missing environment variables in ${location}: ${missing.join(', ')}`)
}

function parsePort(key) {
  const port = Number(values[key])
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${key} must be a port between 1 and 65535.`)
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
    throw new Error(`${key} must be a positive integer number of milliseconds.`)
  }
  return parsed
}

function normalizeOrigin(origin) {
  return String(origin ?? '').trim().replace(/\/+$/, '')
}

function parseCorsOrigins(clientUrl, list) {
  const origins = [clientUrl, ...String(list ?? '').split(',')]
    .map(normalizeOrigin)
    .filter(Boolean)
  return [...new Set(origins)]
}

function parseTrustProxy(raw, fallback) {
  if (raw === undefined || String(raw).trim() === '') return fallback
  const value = String(raw).trim()
  if (value === 'true') return 1
  if (value === 'false') return false
  if (/^\d+$/.test(value)) return Number(value)
  return value
}

const clientUrl = normalizeOrigin(values.CLIENT_URL)

export const env = {
  ...values,
  APP_ENV: appEnv,
  ENV_FILE: loadedFiles.length ? loadedFiles.join(', ') : 'process environment',
  PORT: parsePort('PORT'),
  CLIENT_URL: clientUrl,
  CORS_ORIGINS: parseCorsOrigins(clientUrl, values.CORS_ORIGINS),
  TRUST_PROXY: parseTrustProxy(values.TRUST_PROXY, appEnv === 'production' ? 1 : false),
  SMTP_PORT: values.SMTP_PORT ? parsePort('SMTP_PORT') : undefined,
  MONGO_SERVER_SELECTION_TIMEOUT_MS: optionalPositiveInteger('MONGO_SERVER_SELECTION_TIMEOUT_MS', DEFAULT_SERVER_SELECTION_TIMEOUT_MS),
  MONGO_CONNECT_TIMEOUT_MS: optionalPositiveInteger('MONGO_CONNECT_TIMEOUT_MS', DEFAULT_CONNECT_TIMEOUT_MS),
  DNS_SERVERS: values.DNS_SERVERS?.trim() || undefined,
}

// Make the resolved settings available through process.env as well. Existing
// shell variables are never replaced by values from the environment file.
for (const [key, value] of Object.entries(env)) {
  if (key === 'APP_ENV' || key === 'ENV_FILE' || value === undefined) continue
  if (process.env[key] === undefined) {
    process.env[key] = Array.isArray(value) ? value.join(',') : String(value)
  }
}
process.env.APP_ENV = appEnv
