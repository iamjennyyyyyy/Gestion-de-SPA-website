import Spinner from './Spinner'

export function Async({ loading, error, onRetry, children }) {
  if (loading) return <Spinner />
  if (error) return <ErrorState message={error} onRetry={onRetry} />
  return children
}

export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="bg-white rounded-2xl border border-line p-10 text-center">
      <i className="fa-solid fa-circle-exclamation text-3xl text-red-400 mb-3" />
      <p className="font-semibold text-ink">No se pudieron cargar los datos</p>
      <p className="text-sm text-muted mt-1">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 px-5 py-2.5 bg-brand hover:bg-brand-600 text-white rounded-xl text-sm">
          Reintentar
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon = 'fa-folder-open', title, hint }) {
  return (
    <div className="bg-white rounded-2xl border border-line p-12 text-center">
      <i className={`fa-solid ${icon} text-3xl text-brand-300 mb-3`} />
      <p className="font-semibold text-ink">{title}</p>
      {hint && <p className="text-sm text-muted mt-1">{hint}</p>}
    </div>
  )
}

export function CountBadge({ children }) {
  return (
    <span className="px-2.5 py-0.5 bg-brand-50 text-brand-700 text-xs font-semibold rounded-full">
      {children}
    </span>
  )
}

const ESTADOS = {
  pendiente: 'bg-amber-100 text-amber-700 border-amber-200',
  realizada: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  cancelada: 'bg-red-100 text-red-600 border-red-200',
}

export function EstadoBadge({ estado }) {
  return (
    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border capitalize ${ESTADOS[estado] ?? 'bg-gray-100 text-gray-600 border-gray-200'}`}>
      {estado}
    </span>
  )
}