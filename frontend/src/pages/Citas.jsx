import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { Async, EmptyState, CountBadge, EstadoBadge } from '../components/ui'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import CitaFormModal from '../components/CitaFormModal'
import RealizarModal from '../components/RealizarModal'
import { useToast } from '../components/Toast'
import { addDays, formatDateShort, formatTime, money, todayStr } from '../lib/format'
import Pagination from '../components/Pagination'

const TABS = [
  { key: 'pasadas', label: 'Pasadas (30 días)' },
  { key: 'hoy', label: 'Hoy' },
  { key: 'futuras', label: 'Futuras' },
]

const PAGE_SIZE = 15

export default function Citas() {
  const [tab, setTab] = useState('hoy')
  return (
    <div>
      <div className="flex bg-slate-100 rounded-xl p-1 w-fit mb-5">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
              tab === t.key ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {/* key: al cambiar de pestaña se reinicia el estado y no se ven datos de la anterior */}
      <Lista key={tab} tab={tab} />
    </div>
  )
}

function Lista({ tab }) {
  const toast = useToast()
  const [page, setPage] = useState(1) // Lista tiene key={tab}: al cambiar de pestaña vuelve a la 1
  const hoy = todayStr()
  const qs = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
  if (tab === 'hoy') { qs.set('desde', hoy); qs.set('hasta', hoy) }
  else if (tab === 'futuras') qs.set('desde', addDays(hoy, 1))
  else { qs.set('desde', addDays(hoy, -30)); qs.set('hasta', addDays(hoy, -1)); qs.set('orden', 'desc') }

  const { data, meta, loading, error, reload } = useApi(`/api/citas?${qs}`)
  const [modal, setModal] = useState(null) // { type: 'new'|'edit'|'view'|'realizar'|'cancel', cita }
  const close = () => setModal(null)
  const saved = (msg) => { toast(msg); reload() }

  const citas = data ?? []

  return (
    <>
      <Async loading={loading} error={error} onRetry={reload}>
        <div className="flex items-center justify-between mb-5">
          <CountBadge>{meta?.total ?? citas.length}</CountBadge>
          <button onClick={() => setModal({ type: 'new' })}
            className="px-4 py-2 bg-brand hover:bg-brand-600 text-white text-sm font-medium rounded-xl shadow-sm">
            <i className="fa-solid fa-plus mr-1.5" />Agendar cita
          </button>
        </div>

        {citas.length === 0 ? (
          <EmptyState icon="fa-calendar-check" title="No hay citas en este periodo" />
        ) : (
          <div className="bg-white rounded-2xl border border-line shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="py-3 px-4">Fecha</th><th className="py-3 px-4">Hora</th>
                  <th className="py-3 px-4">Cliente</th><th className="py-3 px-4">Tratamiento</th>
                  <th className="py-3 px-4">Empleado</th><th className="py-3 px-4">Precio</th>
                  <th className="py-3 px-4">Estado</th><th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {citas.map((c) => {
                  const pendiente = c.estado === 'pendiente'
                  return (
                    <tr key={c.idcita} className="hover:bg-slate-50">
                      <td className="py-3 px-4">{formatDateShort(c.fecha)}</td>
                      <td className="py-3 px-4 font-medium text-ink">{formatTime(c.hora)}</td>
                      <td className="py-3 px-4">{c.clientenombre ?? '-'}</td>
                      <td className="py-3 px-4">{c.tratamientonombre ?? '-'}</td>
                      <td className="py-3 px-4">{c.empleadonombre ?? '-'}</td>
                      <td className="py-3 px-4">
                        {c.idpaquetevendido
                          ? <span className="text-xs text-muted">Paquete</span>
                          : money(c.precio)}
                      </td>
                      <td className="py-3 px-4"><EstadoBadge estado={c.estado} /></td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1.5 justify-end items-center">
                          {pendiente && (
                            <button onClick={() => setModal({ type: 'realizar', cita: c })}
                              className="px-2 py-1 text-xs font-semibold text-white bg-emerald-500 hover:bg-emerald-600 rounded-lg">
                              <i className="fa-solid fa-check mr-1" />Realizar
                            </button>
                          )}
                          {pendiente && (
                            <button onClick={() => setModal({ type: 'cancel', cita: c })}
                              className="px-2 py-1 text-xs font-semibold text-white bg-red-400 hover:bg-red-500 rounded-lg">
                              <i className="fa-solid fa-xmark mr-1" />Cancelar
                            </button>
                          )}
                          <button onClick={() => setModal({ type: 'view', cita: c })} aria-label="Ver detalle"
                            className="p-1.5 text-muted hover:text-brand hover:bg-brand-50 rounded-lg">
                            <i className="fa-solid fa-eye" />
                          </button>
                          {pendiente && (
                            <button onClick={() => setModal({ type: 'edit', cita: c })} aria-label="Editar"
                              className="p-1.5 text-muted hover:text-amber-600 hover:bg-amber-50 rounded-lg">
                              <i className="fa-solid fa-pen-to-square" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination meta={meta} onPage={setPage} />
      </Async>

      {modal?.type === 'new' && <CitaFormModal onSaved={saved} onClose={close} />}
      {modal?.type === 'edit' && <CitaFormModal cita={modal.cita} onSaved={saved} onClose={close} />}
      {modal?.type === 'realizar' && <RealizarModal cita={modal.cita} onDone={saved} onClose={close} />}
      {modal?.type === 'view' && <CitaDetalle cita={modal.cita} onClose={close} />}
      {modal?.type === 'cancel' && (
        <ConfirmDialog title="Cancelar cita" confirmLabel="Sí, cancelar cita" cancelLabel="Volver"
          message="La cita quedará cancelada y no se podrá reactivar."
          onConfirm={async () => {
            await api.put(`/api/citas/${modal.cita.idcita}`, { estado: 'cancelada' })
            saved('Cita cancelada')
          }}
          onClose={close} />
      )}
    </>
  )
}

function CitaDetalle({ cita, onClose }) {
  const rows = [
    ['Cliente', cita.clientenombre ?? '-'],
    ['Tratamiento', cita.tratamientonombre ?? '-'],
    ['Empleado', cita.empleadonombre ?? '-'],
    ['Fecha', formatDateShort(cita.fecha)],
    ['Hora', formatTime(cita.hora)],
    ['Precio', cita.idpaquetevendido ? `Incluida en ${cita.paquetenombre ?? 'un paquete'}` : money(cita.precio)],
    ['Observaciones', cita.observaciones || '-'],
  ]
  return (
    <Modal title="Detalle de cita" onClose={onClose}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-ink">Detalle de cita</h3>
        <EstadoBadge estado={cita.estado} />
      </div>
      <dl className="text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2 border-b border-line">
            <dt className="text-muted">{k}</dt><dd className="font-medium text-ink text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {cita.estado === 'realizada' && <Consumo id={cita.idcita} />}
      <button onClick={onClose} className="mt-5 w-full px-4 py-2.5 bg-brand hover:bg-brand-600 text-white rounded-xl text-sm font-medium">
        Cerrar
      </button>
    </Modal>
  )
}

function Consumo({ id }) {
  const { data, loading, error, reload } = useApi(`/api/citas/${id}/materiales`)
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">Materiales utilizados</p>
      <Async loading={loading} error={error} onRetry={reload}>
        {data?.length ? (
          <ul className="space-y-1.5">
            {data.map((m) => (
              <li key={m.idmaterial} className="flex justify-between px-3 py-2 bg-slate-50 rounded-xl text-sm">
                <span>{m.nombrematerial}</span><span className="text-muted">x{m.cantidadmaterialutilizado}</span>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">No se registró consumo.</p>}
      </Async>
    </div>
  )
}