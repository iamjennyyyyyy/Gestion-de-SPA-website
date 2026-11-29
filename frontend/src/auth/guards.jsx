import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { homeFor } from '../config/menu'
import Spinner from '../components/Spinner'

import { ErrorState } from '../components/ui'

export function RequireAuth() {
  const { status, retry } = useAuth()
  const location = useLocation()
  if (status === 'checking') return <Spinner fullScreen />
  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface p-4">
        <ErrorState message="No se pudo conectar con el servidor" onRetry={retry} />
      </div>
    )
  }
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location }} />
  return <Outlet />
}

export function RequireRole({ role }) {
  const { user } = useAuth()
  if (user.rol !== role) return <Navigate to={homeFor(user.rol)} replace />
  return <Outlet />
}

export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={homeFor(user.rol)} replace />
}