import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = String(env.VITE_API_URL ?? '').trim()

  if (!apiUrl) {
    throw new Error('VITE_API_URL must be set in the client environment (client/.env.local, client/.env.production or the hosting build variables).')
  }

  if (command !== 'serve') {
    return { plugins: [react()] }
  }

  const devPort = Number(env.VITE_DEV_PORT)
  if (!Number.isInteger(devPort) || devPort < 1 || devPort > 65535) {
    throw new Error('VITE_DEV_PORT must be a port between 1 and 65535 in the client environment (client/.env.local).')
  }

  return {
    plugins: [react()],
    server: { port: devPort, strictPort: true },
  }
})
