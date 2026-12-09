import dns from 'node:dns'
import mongoose from 'mongoose'
import { env } from './env.js'

const DEFAULT_DNS_SERVERS = ['1.1.1.1', '8.8.8.8']

let hasConnected = false

mongoose.connection.on('disconnected', () => {
  if (hasConnected) console.warn('MongoDB connection lost. Mongoose will keep retrying automatically.')
})
mongoose.connection.on('reconnected', () => {
  hasConnected = true
  console.log('MongoDB reconnected.')
})

function maskCredentials(text) {
  return String(text ?? '').replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, '$1***:***@')
}

function srvHost(uri) {
  const match = /^mongodb\+srv:\/\/(?:[^@/]+@)?([^/?]+)/i.exec(uri)
  return match?.[1]
}

function mongoHost(uri) {
  const masked = maskCredentials(uri)
  const match = /^mongodb(?:\+srv)?:\/\/(?:[^@/]+@)?([^/?]+)/i.exec(masked)
  return match?.[1] ?? 'unknown'
}

function configuredDnsServers() {
  const servers = env.DNS_SERVERS ? env.DNS_SERVERS.split(',') : DEFAULT_DNS_SERVERS
  return servers.map(server => server.trim()).filter(Boolean)
}

// libuv/c-ares can inherit a loopback DNS server that refuses SRV queries
// (common with VPN or proxy adapters on Windows). When that happens, retry
// the Atlas SRV lookup with a public resolver for this process only.
async function prepareSrvLookup(uri) {
  const host = srvHost(uri)
  if (!host) return

  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`)
    return
  } catch (error) {
    const code = error?.code ?? error?.message ?? 'unknown error'
    console.warn(`MongoDB SRV lookup failed with the system DNS resolver (${code}). Retrying with a public resolver for this process.`)
  }

  const servers = configuredDnsServers()
  if (!servers.length) {
    throw new Error(`Cannot resolve the MongoDB SRV record for ${host}: no DNS servers configured. Set DNS_SERVERS in server/.env.${env.APP_ENV}.`)
  }

  try {
    dns.setServers(servers)
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`)
  } catch (error) {
    throw new Error(
      `Cannot resolve the MongoDB SRV record for ${host}. Check the network connection or set DNS_SERVERS in server/.env.${env.APP_ENV}.`,
      { cause: error },
    )
  }

  console.warn(`Using DNS server(s) ${servers.join(', ')} for MongoDB SRV lookups. Set DNS_SERVERS to change this.`)
}

function describeConnectionError(error) {
  const code = error?.code ?? error?.cause?.code
  const message = maskCredentials(error?.message ?? 'Unknown error')
  const lines = [`Reason: ${message}`]
  if (code) lines.push(`Code: ${code}`)

  const servers = error?.reason?.servers
  if (servers) {
    const entries = servers instanceof Map ? [...servers.entries()] : Object.entries(servers)
    for (const [host, description] of entries) {
      const reason = maskCredentials(description?.error?.message ?? description?.type ?? 'unknown error')
      lines.push(`  ${host}: ${reason}`)
    }
  }

  const lower = message.toLowerCase()
  if (lower.includes('cannot resolve the mongodb srv record') || lower.includes('querysrv')) {
    lines.push('Hint: DNS could not resolve the Atlas SRV record. Check your network/DNS, or set DNS_SERVERS to reachable resolvers.')
  } else if (lower.includes('authentication failed') || lower.includes('bad auth')) {
    lines.push('Hint: the database rejected the credentials. Check the username and password in MONGO_URI.')
  } else if (
    lower.includes('whitelist') || lower.includes('not allowed') ||
    lower.includes('tlsv1 alert') || lower.includes('server selection')
  ) {
    lines.push('')
    lines.push('This is the usual response when MongoDB Atlas blocks the connection. Check, in this order:')
    lines.push('  1. Atlas -> Security -> Network Access: add this machine\'s public IP address.')
    lines.push('     For a quick test you can add 0.0.0.0/0, then narrow it afterwards.')
    lines.push('  2. Atlas -> Database -> your cluster: confirm it is running and not Paused.')
    lines.push('     Resume the cluster if it is paused.')
    lines.push('  3. Atlas -> Security -> Database Access: confirm the user exists and its password matches MONGO_URI.')
    lines.push('  4. Wait 1-2 minutes for access-list changes, then run npm run start again.')
    lines.push('  Public IP: https://api.ipify.org (run: (Invoke-RestMethod https://api.ipify.org?format=json).ip)')
  } else if (code === 'ECONNREFUSED') {
    lines.push('Hint: the database refused the connection. Check that MongoDB is running at the host and port in MONGO_URI.')
  } else if (['ENOTFOUND', 'EAI_AGAIN', 'ESERVFAIL'].includes(code)) {
    lines.push('Hint: the database hostname could not be resolved. Check your network connection and DNS settings.')
  }

  return lines.join('\n')
}

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    console.log('MongoDB is already connected.')
    return mongoose.connection
  }

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise()
    return mongoose.connection
  }

  console.log(`Environment: server/${env.ENV_FILE} (APP_ENV=${env.APP_ENV})`)
  console.log(`MongoDB host: ${mongoHost(env.MONGO_URI)}`)
  console.log(`MongoDB timeouts: serverSelection=${env.MONGO_SERVER_SELECTION_TIMEOUT_MS}ms, connect=${env.MONGO_CONNECT_TIMEOUT_MS}ms; DNS_SERVERS=${env.DNS_SERVERS ?? DEFAULT_DNS_SERVERS.join(',')}`)

  try {
    await prepareSrvLookup(env.MONGO_URI)
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: env.MONGO_SERVER_SELECTION_TIMEOUT_MS,
      connectTimeoutMS: env.MONGO_CONNECT_TIMEOUT_MS,
    })
    hasConnected = true
    console.log(`MongoDB connected (${env.APP_ENV}) to database "${mongoose.connection.name}".`)
    return mongoose.connection
  } catch (error) {
    console.error(`MongoDB connection failed (${env.APP_ENV}, server selection timeout ${env.MONGO_SERVER_SELECTION_TIMEOUT_MS}ms).`)
    console.error(describeConnectionError(error))
    throw new Error(
      `MongoDB connection failed for the ${env.APP_ENV} environment. See the details above.`,
      { cause: error },
    )
  }
}
