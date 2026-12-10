import axios from 'axios'
import { clearToken, getToken } from './tokenStorage.js'

const baseURL = String(import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

if (!baseURL) {
  throw new Error('VITE_API_URL is not configured. Set it in the client environment before starting or building the app.')
}

export const api = axios.create({
  baseURL,
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && getToken()) {
      clearToken()
      window.dispatchEvent(new Event('eventhive:logout'))
    }
    return Promise.reject(error)
  },
)

export const SERVER_UNREACHABLE_MESSAGE = 'Cannot reach the server. Please make sure the backend is running.'

export function getApiError(error) {
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
      return 'The server took too long to respond. Please make sure the backend is running.'
    }
    return SERVER_UNREACHABLE_MESSAGE
  }

  return error.response.data?.error || 'Something went wrong. Please try again.'
}

export function getFieldErrors(error) {
  return error.response?.data?.errors || {}
}
