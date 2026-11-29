// NotFound.jsx
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { homeFor } from '../config/menu'

export default function NotFound() {
  const { user } = useAuth()
  return (
    <div className="text-center py-20">
      <p className="text-5xl font-bold text-brand">404</p>
      <p className="text-muted mt-2">Esta página no existe.</p>
      <Link to={homeFor(user.rol)} className="inline-block mt-4 px-5 py-2.5 bg-brand text-white rounded-xl text-sm">
        Volver al inicio
      </Link>
    </div>
  )
}