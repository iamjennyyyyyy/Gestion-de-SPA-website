const TOKEN_KEY = 'spa_token'
const REFRESH_KEY = 'spa_refresh'

// Limpia el token viejo que pudo quedar en localStorage
try { localStorage.removeItem(TOKEN_KEY) } catch { /* sin acceso */ }

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  getRefresh: () => sessionStorage.getItem(REFRESH_KEY),
  set: (t, r) => {
    sessionStorage.setItem(TOKEN_KEY, t)
    if (r) sessionStorage.setItem(REFRESH_KEY, r)
  },
  clear: () => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(REFRESH_KEY)
  },
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.status = status
    this.data = data
  }
}

let onUnauthorized = () => {}
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

async function send(method, url, body, auth, signal) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (auth && token) headers.Authorization = `Bearer ${token}`
  try {
    return await fetch(url, {
      method,
      headers,
      signal,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (e) {
    if (e.name === 'AbortError') throw e
    throw new ApiError('No se pudo conectar con el servidor', 0)
  }
}

// Renovación única compartida: si varias peticiones fallan a la vez, hacen un solo refresh
let refreshing = null
async function doRefresh() {
  try {
    const refreshToken = tokenStore.getRefresh()
    if (!refreshToken) return false
    const res = await send('POST', '/api/auth/refresh', { refreshToken }, false)
    if (!res.ok) return false
    const data = await res.json()
    tokenStore.set(data.token)
    return true
  } catch {
    return false
  }
}
function renovar() {
  refreshing ??= doRefresh().finally(() => { refreshing = null })
  return refreshing
}

// fetch con renovación automática del token (un solo reintento)
export async function authFetch(method, url, body, { auth = true, signal } = {}) {
  let res = await send(method, url, body, auth, signal)
  if (res.status === 401 && auth) {
    if (await renovar()) res = await send(method, url, body, auth, signal)
    if (res.status === 401) onUnauthorized()
  }
  return res
}

async function request(method, url, body, opts) {
  const res = await authFetch(method, url, body, opts)
  let data = null
  try { data = await res.json() } catch { /* respuesta sin cuerpo */ }
  if (!res.ok) throw new ApiError(data?.error || `Error ${res.status}`, res.status, data)
  return data
}

export const api = {
  get: (url, opts) => request('GET', url, undefined, opts),
  post: (url, body, opts) => request('POST', url, body, opts),
  put: (url, body, opts) => request('PUT', url, body, opts),
  patch: (url, body, opts) => request('PATCH', url, body, opts),
  del: (url, opts) => request('DELETE', url, undefined, opts),
}