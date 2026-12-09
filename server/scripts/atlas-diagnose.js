import { readFileSync } from 'node:fs'
import dns from 'node:dns'
import net from 'node:net'
import dotenv from 'dotenv'
import mongoose from 'mongoose'

const ENV_FILE = new URL('../.env.production', import.meta.url)
const DEFAULT_DNS_SERVERS = ['1.1.1.1', '8.8.8.8']
const CONNECT_TIMEOUT_MS = 10_000
const TCP_TIMEOUT_MS = 10_000

function maskCredentials(text) {
  return String(text ?? '').replace(/^(mongodb(?:\+srv)?:\/\/).*@/i, '$1***:***@')
}

function maskedUri(uri) {
  return String(uri).replace(/^(mongodb(?:\+srv)?:\/\/).*@/i, '$1***:***@')
}

function maskProxy(value) {
  try {
    const url = new URL(value)
    const auth = url.username || url.password ? '***:***@' : ''
    return `${url.protocol}//${auth}${url.host}`
  } catch {
    return 'set (value could not be parsed)'
  }
}

function proxyLine(name) {
  const value = process.env[name] ?? process.env[name.toLowerCase()]
  return `${name}: ${value ? `set (${maskProxy(value)})` : 'not set'}`
}

function uriHost(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/(?:[^@/]+@)?([^/?]+)/i.exec(uri)
  return match?.[1] ?? ''
}

function standardHosts(uri) {
  return uriHost(uri).split(',').map(entry => {
    const value = entry.trim()
    const ipv6 = /^\[([^\]]+)\](?::(\d+))?$/.exec(value)
    if (ipv6) return { host: ipv6[1], port: Number(ipv6[2] ?? 27017) }
    const separator = value.lastIndexOf(':')
    if (separator > 0 && /^\d+$/.test(value.slice(separator + 1))) {
      return { host: value.slice(0, separator), port: Number(value.slice(separator + 1)) }
    }
    return { host: value, port: 27017 }
  }).filter(entry => entry.host)
}

function dnsServersFromEnv(values) {
  const configured = values.DNS_SERVERS?.trim()
  const source = configured ? configured.split(',') : DEFAULT_DNS_SERVERS
  return source.map(server => server.trim()).filter(Boolean)
}

async function resolveHosts(uri, values) {
  if (!uri.startsWith('mongodb+srv://')) {
    return { hosts: standardHosts(uri), via: 'connection string' }
  }

  const host = uriHost(uri)
  const dnsServers = dnsServersFromEnv(values)

  try {
    const records = await dns.promises.resolveSrv(`_mongodb._tcp.${host}`)
    return {
      hosts: records.map(record => ({ host: record.name, port: record.port })),
      via: 'system DNS',
    }
  } catch (error) {
    console.log(`  System DNS SRV lookup failed: ${error.code ?? error.message}`)
    console.log(`  Retrying with ${dnsServers.join(', ')} (process-local DNS change).`)
  }

  dns.setServers(dnsServers)
  const records = await dns.promises.resolveSrv(`_mongodb._tcp.${host}`)
  return {
    hosts: records.map(record => ({ host: record.name, port: record.port })),
    via: dnsServers.join(', '),
  }
}

function tcpProbe({ host, port }, timeoutMs = TCP_TIMEOUT_MS) {
  return new Promise(resolve => {
    const started = Date.now()
    const socket = net.connect({ host, port })
    let settled = false

    function finish(ok, detail) {
      if (settled) return
      settled = true
      const ms = Date.now() - started
      socket.destroy()
      resolve({ host, port, ok, ms, detail })
    }

    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish(true, 'connected'))
    socket.once('timeout', () => finish(false, `timeout after ${timeoutMs}ms`))
    socket.once('error', error => finish(false, error.code ?? error.message))
  })
}

async function getPublicIp() {
  const response = await fetch('https://api.ipify.org?format=json', {
    signal: AbortSignal.timeout(CONNECT_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = await response.json()
  return data.ip
}

async function testMongoose(uri) {
  console.log('\nMongoose connection test (10s timeout)')
  const started = Date.now()

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: CONNECT_TIMEOUT_MS,
      connectTimeoutMS: CONNECT_TIMEOUT_MS,
    })
    const ping = await mongoose.connection.db.admin().command({ ping: 1 })
    const ms = Date.now() - started
    console.log(`  SUCCESS in ${ms}ms (ping ok=${ping.ok === 1})`)
    return { ok: true, error: null, ms }
  } catch (error) {
    const ms = Date.now() - started
    console.log(`  FAILED in ${ms}ms`)
    console.log(`  ${error.name}: ${maskCredentials(error.message)}`)
    if (error.code) console.log(`  code: ${error.code}`)

    const servers = error?.reason?.servers
    if (servers) {
      const entries = servers instanceof Map ? [...servers.entries()] : Object.entries(servers)
      for (const [host, description] of entries) {
        const reason = maskCredentials(description?.error?.message ?? description?.type ?? 'unknown error')
        console.log(`  ${host}: ${reason}`)
      }
    }

    return { ok: false, error, ms }
  } finally {
    await mongoose.disconnect().catch(() => {})
  }
}

function printDiagnosis({ mongoOk, tcpResults, httpsOk, error, proxyDetected }) {
  console.log('\nDiagnosis')
  console.log('---------')

  if (mongoOk) {
    console.log('MongoDB connection succeeded. The production environment and Atlas access are working.')
    return
  }

  const allTcpOk = tcpResults.length > 0 && tcpResults.every(result => result.ok)
  const anyTcpOk = tcpResults.some(result => result.ok)
  const message = String(error?.message ?? '').toLowerCase()
  const tlsRejected = message.includes('tlsv1 alert') || message.includes('ssl alert number 80') || message.includes('internal error')

  if (allTcpOk && tlsRejected) {
    console.log('TCP port 27017 is reachable on every shard, but Atlas rejects the TLS handshake.')
    if (httpsOk) {
      console.log('Node TLS is working because the HTTPS request to api.ipify.org succeeded.')
    } else {
      console.log('The HTTPS check also failed, so TLS on this machine is suspect (proxy, VPN, antivirus or firewall).')
    }
    console.log('Most likely: (a) this public IP is not allowed in Atlas Network Access, or (b) the Atlas cluster is paused.')
    console.log('Least likely: (c) a Node v24 TLS bug when general HTTPS works and TCP reaches Atlas.')
  } else if (!anyTcpOk) {
    console.log('TCP port 27017 failed on every shard.')
    console.log('Most likely: (d) VPN, proxy, antivirus or firewall is blocking or altering traffic, or the network blocks Atlas.')
  } else if (!httpsOk) {
    console.log('General HTTPS also failed. This points to (d) a proxy/VPN/antivirus/firewall or local TLS problem, not Atlas specifically.')
  } else if (message.includes('authentication') || message.includes('bad auth')) {
    console.log('Atlas was reached, but authentication failed. Check the database user and password in .env.production.')
  } else {
    console.log('Atlas was reached but the connection did not become ready. Check the Atlas cluster state and Network Access list.')
  }

  if (proxyDetected) {
    console.log('Proxy environment variables are set. A proxy can intercept or block TLS; test with them unset before changing Atlas.')
  }
}

async function main() {
  console.log('EventHive Atlas diagnostics')
  console.log('===========================')

  let values
  try {
    values = dotenv.parse(readFileSync(ENV_FILE))
  } catch {
    console.error('Cannot read server/.env.production.')
    process.exitCode = 1
    return
  }

  const uri = values.MONGO_URI?.trim()
  if (!uri) {
    console.error('MONGO_URI is missing from server/.env.production.')
    process.exitCode = 1
    return
  }

  console.log(`Node: ${process.versions.node}`)
  console.log(`OpenSSL: ${process.versions.openssl}`)
  console.log(`Platform: ${process.platform} ${process.arch}`)
  console.log('Env file: server/.env.production')
  console.log(`MONGO_URI: ${maskedUri(uri)}`)
  console.log(proxyLine('HTTP_PROXY'))
  console.log(proxyLine('HTTPS_PROXY'))
  console.log(`NODE_EXTRA_CA_CERTS: ${process.env.NODE_EXTRA_CA_CERTS ? `set (${process.env.NODE_EXTRA_CA_CERTS})` : 'not set'}`)

  const proxyDetected = Boolean(
    process.env.HTTP_PROXY || process.env.http_proxy ||
    process.env.HTTPS_PROXY || process.env.https_proxy ||
    process.env.NODE_EXTRA_CA_CERTS,
  )

  let publicIp = 'unavailable'
  let httpsOk = false
  try {
    publicIp = await getPublicIp()
    httpsOk = true
    console.log(`Public IP: ${publicIp}`)
    console.log('HTTPS to api.ipify.org: OK (general TLS works)')
  } catch (error) {
    console.log(`Public IP: unavailable (${maskCredentials(error.message)})`)
    console.log('HTTPS to api.ipify.org: FAILED (general TLS or network problem)')
  }

  console.log('\nDNS and shard hosts')
  console.log('-------------------')
  let hosts
  try {
    const resolved = await resolveHosts(uri, values)
    hosts = resolved.hosts
    console.log(`Resolved via: ${resolved.via}`)
    for (const { host, port } of hosts) console.log(`  ${host}:${port}`)
  } catch (error) {
    console.error(`DNS resolution failed: ${error.code ?? error.message}`)
    process.exitCode = 1
    return
  }

  console.log('\nTCP test to each shard (port 27017)')
  console.log('------------------------------------')
  const tcpResults = await Promise.all(hosts.map(host => tcpProbe(host)))
  for (const result of tcpResults) {
    console.log(`  ${result.host}:${result.port} ${result.ok ? 'OK' : 'FAIL'} (${result.ms}ms) - ${result.detail}`)
  }

  const mongo = await testMongoose(uri)
  printDiagnosis({ mongoOk: mongo.ok, tcpResults, httpsOk, error: mongo.error, proxyDetected })

  if (!mongo.ok) process.exitCode = 1
}

await main()
