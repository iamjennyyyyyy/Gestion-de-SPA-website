
import { Fragment, useState } from 'react'
import { useApi } from '../hooks/useApi'
import { Async, EmptyState, CountBadge, EstadoBadge } from '../components/ui'
import RelationList from '../components/RelationList'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../components/Toast'
import { api } from '../lib/api'
import { formatDateShort, formatTime, money, todayStr } from '../lib/format'

function vigencia(p, hoy) {
  if (hoy < p.fechainicio) return ['Por iniciar', 'bg-sky-100 text-sky-700 border-sky-200']
  if (hoy > p.fechafin) return ['Vencido', 'bg-gray-100 text-gray-500 border-gray-200']
  return ['Activo', 'bg-emerald-100 text-emerald-700 border-emerald-200']
}

export default function PaquetesVendidos() {
  const { data, loading, error, reload } = useApi('/api/paquetes-vendidos')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [open, setOpen] = useState(null)
  const [cancelando, setCancelando] = useState(null)
  const [tick, setTick] = useState({})

  const toast = useToast()
  const hoy = todayStr()

  const rows = (data ?? [])
    .filter((p) => (!desde || p.fechacompra >= desde) && (!hasta || p.fechacompra <= hasta))
    .sort((a, b) => b.fechacompra.localeCompare(a.fechacompra) || b.idpaquetevendido - a.idpaquetevendido)

  return (
    <Async loading={loading} error={error} onRetry={reload}>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <CountBadge>{rows.length}</CountBadge>
        <span className="text-xs text-muted ml-2">Comprados entre</span>

        <input
          type="date"
          value={desde}
          onChange={(e) => setDesde(e.target.value)}
          aria-label="Desde"
          className="px-2.5 py-1.5 border border-line rounded-lg text-xs bg-white"
        />

        <span className="text-xs text-muted">y</span>

        <input
          type="date"
          value={hasta}
          onChange={(e) => setHasta(e.target.value)}
          aria-label="Hasta"
          className="px-2.5 py-1.5 border border-line rounded-lg text-xs bg-white"
        />

        {(desde || hasta) && (
          <button
            onClick={() => { setDesde(''); setHasta('') }}
            className="px-3 py-1.5 bg-gray-200 text-muted text-xs rounded-lg"
          >
            Limpiar
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="fa-receipt"
          title="Sin paquetes vendidos"
          hint="Aquí aparecerán las ventas de paquetes."
        />
      ) : (
        <div className="space-y-3">
          {rows.map((p) => {
            const [txt, cls] = vigencia(p, hoy)
            const isOpen = open === p.idpaquetevendido

            return (
              <Fragment key={p.idpaquetevendido}>
                <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
                  <button
                    onClick={() => setOpen(isOpen ? null : p.idpaquetevendido)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <h4 className="font-medium text-ink">{p.paquetenombre}</h4>
                      <p className="text-xs text-muted">
                        {p.clientenombre} · Compra: {formatDateShort(p.fechacompra)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${cls}`}>
                        {txt}
                      </span>
                      <span className="font-bold text-brand">{money(p.precio)}</span>
                      <i className={`fa-solid fa-chevron-down text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-line bg-slate-50 p-4 grid md:grid-cols-2 gap-5">
                      <dl className="text-sm space-y-1.5">
                        {[
                          ['Inicio', formatDateShort(p.fechainicio)],
                          ['Fin', formatDateShort(p.fechafin)],
                          ['Tratamientos', p.tratamientos || '-'],
                        ].map(([k, v]) => (
                          <div
                            key={k}
                            className="flex justify-between gap-3 px-3 py-2 bg-white rounded-xl border border-line"
                          >
                            <dt className="text-muted">{k}</dt>
                            <dd className="font-medium text-ink text-right">{v}</dd>
                          </div>
                        ))}
                      </dl>

                      <RelationList
                        key={`${p.idpaquetevendido}-${tick[p.idpaquetevendido] ?? 0}`}
                        title="Citas del paquete"
                        icon="fa-calendar-check"
                        url={`/api/citas/paquete-vendido/${p.idpaquetevendido}`}
                        itemKey={(c) => c.idcita}
                        empty="Sin citas registradas"
                        renderItem={(c) => (
                          <div className="flex items-center gap-3">
                            <div>
                              <span className="font-medium text-ink">{c.tratamientonombre}</span>
                              <span className="block text-xs text-muted">
                                {formatDateShort(c.fecha)} {formatTime(c.hora)}
                              </span>
                            </div>
                            <EstadoBadge estado={c.estado} />
                          </div>
                        )}
                        footer={(items) =>
                          items.some((c) => c.estado === 'pendiente') && (
                            <button
                              onClick={() => setCancelando(p)}
                              className="mt-3 text-xs text-red-500 font-medium"
                            >
                              <i className="fa-solid fa-ban mr-1" />
                              Cancelar todas las citas pendientes
                            </button>
                          )
                        }
                      />
                    </div>
                  )}
                </div>
              </Fragment>
            )
          })}
        </div>
      )}

      {cancelando && (
        <ConfirmDialog
          title="Cancelar citas del paquete"
          confirmLabel="Sí, cancelar todas"
          cancelLabel="Volver"
          message="Se cancelarán todas las citas pendientes de este paquete. El cobro del paquete no se anula."
          onConfirm={async () => {
            try {
              const r = await api.post(
                `/api/paquetes-vendidos/${cancelando.idpaquetevendido}/cancelar-citas`
              )

              toast(`${r.data.canceladas} cita(s) canceladas`)

              setTick((t) => ({
                ...t,
                [cancelando.idpaquetevendido]:
                  (t[cancelando.idpaquetevendido] ?? 0) + 1,
              }))

              setCancelando(null)
            } catch (err) {
              toast(err.response?.data?.error || err.message)
              throw err
            }
          }}
          onClose={() => setCancelando(null)}
        />
      )}
    </Async>
  )
}
