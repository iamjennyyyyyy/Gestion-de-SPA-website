import { useMemo, useState } from 'react'
import { useApi } from '../hooks/useApi'
import { Async, EmptyState, CountBadge } from '../components/ui'
import { money } from '../lib/format'
import { useDebounced } from '../hooks/useDebounced'

export default function Tratamientos() {
  const { data, loading, error, reload } = useApi('/api/tratamientos')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')

  const categorias = useMemo(
    () => [...new Set((data ?? []).map((t) => t.categorianombre).filter(Boolean))].sort(),
    [data],
  )

  const debouncedQ = useDebounced(q);

const lista = useMemo(() => {
  const term = debouncedQ.trim().toLowerCase();

  return (data ?? []).filter(
    (t) =>
      (!cat || t.categorianombre === cat) &&
      t.nombre.toLowerCase().includes(term),
  );
}, [data, debouncedQ, cat]);

  return (
    <Async loading={loading} error={error} onRetry={reload}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
        <CountBadge>{lista.length}</CountBadge>
        <input
          value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tratamiento..."
          aria-label="Buscar tratamiento"
          className="flex-1 px-4 py-2 border border-line rounded-xl text-sm bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <select
          value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar por categoría"
          className="px-3 py-2 border border-line rounded-xl text-sm bg-white"
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {lista.length === 0 ? (
        <EmptyState icon="fa-spa" title="Sin resultados" hint="Prueba con otro filtro o búsqueda." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {lista.map((t) => (
            <div key={t.idtratamiento} className="bg-white rounded-2xl border border-line shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-spa text-brand" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-ink truncate">{t.nombre}</h4>
                  <p className="text-xs text-muted mt-0.5 line-clamp-2">{t.descripcion || 'Sin descripción'}</p>
                </div>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-line">
                <span className="text-lg font-bold text-brand">{money(t.precio)}</span>
                <div className="text-right text-xs text-muted">
                  <div>{t.duracion} min</div>
                  {t.categorianombre && <div className="text-brand font-medium">{t.categorianombre}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Async>
  )
}