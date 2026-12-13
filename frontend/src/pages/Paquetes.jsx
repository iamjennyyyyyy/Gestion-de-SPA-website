
import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { Async, EmptyState, CountBadge } from '../components/ui'
import Modal from '../components/Modal'
import VenderPaquete from '../components/VenderPaquete'
import { useToast } from '../components/Toast'
import { money } from '../lib/format'

export default function Paquetes() {
  const { data, loading, error, reload } = useApi('/api/paquetes')
  const [selected, setSelected] = useState(null)
  const [vendiendo, setVendiendo] = useState(null)
  const toast = useToast()

  return (
    <Async loading={loading} error={error} onRetry={reload}>
      <div className="mb-5">
        <CountBadge>{data?.length ?? 0}</CountBadge>
      </div>

      {!data?.length ? (
        <EmptyState
          icon="fa-box"
          title="No hay paquetes disponibles"
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.map((p) => (
            <div
              key={p.idpaquete}
              className="bg-white rounded-2xl border border-line shadow-sm p-5 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <i className="fa-solid fa-gift text-amber-500" />
                </div>

                <div className="min-w-0">
                  <h4 className="font-semibold text-ink">
                    {p.paquetenombre}
                  </h4>

                  {p.duraciontotal && (
                    <p className="text-xs text-muted mt-0.5">
                      {p.duraciontotal} min en total
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-line gap-2">
                <span className="text-lg font-bold text-brand">
                  {money(p.precio)}
                </span>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setVendiendo(p)}
                    className="px-3 py-1.5 bg-brand hover:bg-brand-600 text-white text-xs font-medium rounded-xl"
                  >
                    Vender
                  </button>

                  <button
                    onClick={() => setSelected(p)}
                    className="text-xs text-brand hover:text-brand-600 font-medium"
                  >
                    Ver contenido
                    <i className="fa-solid fa-chevron-right ml-0.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <PaqueteDetalle
          paquete={selected}
          onClose={() => setSelected(null)}
        />
      )}

      {vendiendo && (
        <VenderPaquete
          paquete={vendiendo}
          onClose={() => setVendiendo(null)}
          onSold={(msg) => toast(msg)}
        />
      )}
    </Async>
  )
}

// Componente aparte: solo se monta con el modal abierto, así useApi
// pide los datos al abrir y nunca arrastra estado del paquete anterior.
function PaqueteDetalle({ paquete, onClose }) {
  const { data, loading, error, reload } = useApi(
    `/api/paquetes/${paquete.idpaquete}/tratamientos`
  )

  return (
    <Modal title={paquete.paquetenombre} onClose={onClose}>
      <div className="flex items-center justify-between mb-4 gap-3">
        <h3 className="text-lg font-semibold text-ink">
          <i className="fa-solid fa-gift text-amber-500 mr-2" />
          {paquete.paquetenombre}
        </h3>

        <CountBadge>{money(paquete.precio)}</CountBadge>
      </div>

      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
        Tratamientos incluidos
      </p>

      <Async loading={loading} error={error} onRetry={reload}>
        {data?.length ? (
          <ul className="space-y-2">
            {data.map((t) => (
              <li
                key={t.idtratamiento}
                className="flex items-center justify-between px-3 py-2.5 bg-brand-50 rounded-xl text-sm"
              >
                <span className="text-ink">
                  {t.tratamientonombre}
                  <span className="block text-xs text-muted">
                    {t.categorianombre} · {t.duracion} min
                  </span>
                </span>

                <span className="text-xs text-muted">
                  {money(t.precio)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted py-2">
            Este paquete no tiene tratamientos asignados.
          </p>
        )}
      </Async>

      <button
        onClick={onClose}
        className="mt-5 w-full px-4 py-2.5 bg-brand hover:bg-brand-600 text-white rounded-xl text-sm font-medium"
      >
        Cerrar
      </button>
    </Modal>
  )
}
