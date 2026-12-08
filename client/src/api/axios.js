import axios from 'axios'
import { clearToken, getToken } from './tokenStorage.js'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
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

export function getApiError(error) {
  return error.response?.data?.error || 'Something went wrong. Please try again.'
}

export function getFieldErrors(error) {
  return error.response?.data?.errors || {}
}
