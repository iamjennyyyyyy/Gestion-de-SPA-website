
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { api, tokenStore, setUnauthorizedHandler } from '../lib/api'
import { startRealtime, stopRealtime } from '../lib/realtime'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // 'checking' mientras validamos un token guardado
  const [status, setStatus] = useState(tokenStore.get() ? 'checking' : 'anonymous')

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
    setStatus('anonymous')
  }, [])

  useEffect(() => {
    if (status === 'authenticated') startRealtime()
    else stopRealtime()
  }, [status])

  useEffect(() => {
    setUnauthorizedHandler(logout)
  }, [logout])

  // Carga y valida el perfil del usuario
  const loadProfile = useCallback(async () => {
    try {
      const r = await api.get('/api/auth/perfil')

      setUser({
        id: r.data.idusuario,
        username: r.data.username,
        rol: r.data.rol
      })

      setStatus('authenticated')
    } catch (e) {
      // 401: token inválido. api.js ya ejecutó logout.
      // Otros errores: conservamos el token.
      if (e.status !== 401) setStatus('error')
    }
  }, [])

  // Valida el token al iniciar la aplicación
  useEffect(() => {
  if (!tokenStore.get()) return

  let cancelled = false

  Promise.resolve().then(() => {
    if (!cancelled) loadProfile()
  })

  return () => {
    cancelled = true
  }
}, [loadProfile])

  // Permite reintentar la carga del perfil
  const retry = useCallback(() => {
    setStatus('checking')
    loadProfile()
  }, [loadProfile])

  const login = useCallback(async (username, contrasena) => {
    const res = await api.post(
      '/api/auth/login',
      { username, contrasena },
      { auth: false }
    )

    tokenStore.set(res.token, res.refreshToken)
    setUser(res.usuario)
    setStatus('authenticated')
  }, [])

  const value = useMemo(
    () => ({ user, status, login, logout, retry }),
    [user, status, login, logout, retry]
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)

  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>')

  return ctx
}
