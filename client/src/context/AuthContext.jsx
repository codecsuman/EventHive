import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api } from '../api/axios.js'
import { clearToken, getToken, setToken as persistToken } from '../api/tokenStorage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null)
  const [token, setTokenState] = useState(() => getToken())
  const [loading, setLoading] = useState(() => Boolean(getToken()))

  const saveSession = useCallback((nextToken, nextOrg) => {
    persistToken(nextToken)
    setTokenState(nextToken)
    setOrg(nextOrg)
  }, [])

  const clearSession = useCallback(() => {
    clearToken()
    setTokenState(null)
    setOrg(null)
  }, [])

  useEffect(() => {
    const storedToken = getToken()

    if (!storedToken) {
      setLoading(false)
      return undefined
    }

    let active = true
    setLoading(true)

    api.get('/auth/me')
      .then(({ data }) => {
        if (active) setOrg(data.org)
      })
      .catch(() => {
        if (active) clearSession()
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [clearSession])

  useEffect(() => {
    const handleForcedLogout = () => clearSession()
    window.addEventListener('eventhive:logout', handleForcedLogout)
    return () => window.removeEventListener('eventhive:logout', handleForcedLogout)
  }, [clearSession])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    saveSession(data.token, data.org)
    return data.org
  }, [saveSession])

  const register = useCallback(async (formData) => {
    const { data } = await api.post('/auth/register', formData)
    saveSession(data.token, data.org)
    return data.org
  }, [saveSession])

  const logout = useCallback(async () => {
    try {
      if (getToken()) await api.post('/auth/logout')
    } catch {
      // Clear the local session even if the server is unreachable.
    } finally {
      clearSession()
    }
  }, [clearSession])

  const value = useMemo(
    () => ({ org, token, loading, login, register, logout }),
    [org, token, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider.')
  return context
}
