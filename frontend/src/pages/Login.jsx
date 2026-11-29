import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { homeFor } from '../config/menu'
import Spinner from '../components/Spinner'

export default function Login() {
  const { status, user, login } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', contrasena: '' })
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (status === 'checking') return <Spinner fullScreen />
  if (status === 'authenticated') {
    return <Navigate to={location.state?.from?.pathname ?? homeFor(user.rol)} replace />
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function onSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.username.trim(), form.contrasena)
      // al autenticarse, el <Navigate> de arriba redirige solo
    } catch (err) {
      setError(err.message)
      setLoading(false)
    }
  }

  const input = 'w-full px-4 py-3 bg-[#f9fafb] border border-line rounded-xl text-sm text-ink ' +
    'focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all'

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-linear-to-br from-[#2ecc71] via-[#27ae60] to-[#8e44ad]">
      <div className="w-full max-w-md bg-white/95 rounded-3xl shadow-2xl p-10">
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-brand flex items-center justify-center shadow-lg">
            <i className="fa-solid fa-spa text-white text-3xl" />
          </div>
          <h1 className="text-2xl font-bold text-ink">Belleza & Relax</h1>
          <p className="text-muted text-sm mt-1 font-light">Tu espacio de calma, cuidado y bienestar</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-muted mb-1.5">Usuario</label>
            <input id="username" className={input} value={form.username} onChange={set('username')}
              autoComplete="username" required autoFocus />
          </div>

          <div>
            <label htmlFor="contrasena" className="block text-sm font-medium text-muted mb-1.5">Contraseña</label>
            <div className="relative">
              <input id="contrasena" className={`${input} pr-10`} type={show ? 'text' : 'password'}
                value={form.contrasena} onChange={set('contrasena')}
                autoComplete="current-password" required />
              <button type="button" onClick={() => setShow((s) => !s)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted text-sm"
                aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
                <i className={`fa-regular ${show ? 'fa-eye-slash' : 'fa-eye'}`} />
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-3 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white font-semibold
              rounded-xl shadow-md text-sm flex items-center justify-center gap-2 transition-all">
            {loading
              ? <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              : <>Iniciar Sesión <i className="fa-solid fa-arrow-right text-xs" /></>}
          </button>

          {error && (
            <div role="alert" className="text-center text-sm text-red-500 bg-red-50 rounded-xl py-2.5 px-4 border border-red-100">
              <i className="fa-solid fa-circle-exclamation mr-1.5" />{error}
            </div>
          )}
        </form>
      </div>
    </div>
  )
}