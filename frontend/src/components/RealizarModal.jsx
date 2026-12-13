import { useState } from 'react'
import Modal from './Modal'
import { Async } from './ui'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { formatDateShort, todayStr } from '../lib/format'
import { inputCls } from '../lib/styles'

// Input pequeño para la cantidad (sin w-full, que es lo que tapaba el nombre y el stock)
const qtyCls =
  'shrink-0 px-2 py-1.5 border border-line rounded-lg text-sm text-center bg-white ' +
  'focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20'

export default function RealizarModal({ cita, onDone, onClose }) {
  const plan = useApi(`/api/tratamientos/${cita.idtratamiento}/materiales`)
  const all = useApi('/api/materiales')
  return (
    <Modal title="Realizar cita" onClose={onClose}>
      <h3 className="text-lg font-semibold text-ink">
        <i className="fa-solid fa-circle-check text-brand mr-2" />Realizar cita
      </h3>
      <p className="text-xs text-muted mt-1 mb-4">{cita.clientenombre} · {cita.tratamientonombre}</p>
      <Async loading={plan.loading || all.loading} error={plan.error || all.error}
        onRetry={() => { plan.reload(); all.reload() }}>
        <Form cita={cita} plan={plan.data ?? []} all={all.data ?? []} onDone={onDone} onClose={onClose} />
      </Async>
    </Modal>
  )
}

function Form({ cita, plan, all, onDone, onClose }) {
  const nombreDe = Object.fromEntries(all.map((m) => [m.idmaterial, m.nombre]))
  const [items, setItems] = useState(() =>
    plan.map((m) => ({
      idmaterial: m.idmaterial,
      nombre: m.nombrematerial ?? nombreDe[m.idmaterial] ?? `Material ${m.idmaterial}`,
      cantidad: m.cantidad,
      extra: false,
    })))
  const [add, setAdd] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const stock = Object.fromEntries(all.map((m) => [m.idmaterial, m.cantidad]))
  const disponibles = all.filter((m) => !items.some((i) => i.idmaterial === m.idmaterial))
  const total = items.reduce((s, i) => s + i.cantidad, 0)

  const setQty = (idx, v) =>
    setItems((l) => l.map((it, i) => (i === idx ? { ...it, cantidad: Math.min(1000000, Math.max(0, parseInt(v, 10) || 0)) } : it)))

  function agregar() {
    const m = all.find((x) => String(x.idmaterial) === add)
    if (!m) return
    setItems((l) => [...l, { idmaterial: m.idmaterial, nombre: m.nombre, cantidad: 1, extra: true }])
    setAdd('')
  }

  async function confirmar() {
    setError('')
    setSaving(true)
    try {
      await api.post(`/api/citas/${cita.idcita}/realizar`, {
        materiales: items.map(({ idmaterial, cantidad }) => ({ idmaterial, cantidad })),
      })
      onDone('Cita realizada')
      onClose()
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <>
      {cita.fecha > todayStr() && (
        <p className="mb-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Esta cita estaba para el {formatDateShort(cita.fecha)}. Al confirmarla se registrará hoy a las{' '}
          {new Date().toTimeString().slice(0, 5)}.
        </p>
      )}
      <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">Materiales utilizados</p>
      {items.length === 0 && <p className="text-sm text-muted py-2">Este tratamiento no tiene materiales asignados.</p>}
      <ul className="space-y-2">
        {items.map((it, idx) => {
          const falta = it.cantidad > (stock[it.idmaterial] ?? 0)
          return (
            <li key={it.idmaterial}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 bg-slate-50 rounded-xl border border-line">
              <div className="min-w-0">
                <p className="text-sm font-medium text-ink [overflow-wrap:anywhere]">{it.nombre}</p>
                <p className={`text-xs ${falta ? 'text-red-500' : 'text-muted'}`}>
                  Stock: {stock[it.idmaterial] ?? 0}{it.extra && ' · adicional'}
                </p>
              </div>
              <div className="flex items-center gap-2">
              <input type="text" inputMode="numeric" value={it.cantidad}
                aria-label={`Cantidad de ${it.nombre}`}
                onChange={(e) => setQty(idx, e.target.value.replace(/\D/g, ''))}
                className={qtyCls}
                style={{ width: `calc(${Math.max(2, String(it.cantidad).length)}ch + 1.5rem)` }} />
                {it.extra && (
                  <button onClick={() => setItems((l) => l.filter((_, i) => i !== idx))} aria-label="Quitar"
                    className="text-muted hover:text-red-500"><i className="fa-solid fa-xmark" /></button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {disponibles.length > 0 && (
        <div className="flex gap-2 mt-3">
          <select value={add} onChange={(e) => setAdd(e.target.value)} className={`${inputCls} min-w-0`}>
            <option value="">Agregar material adicional...</option>
            {disponibles.map((m) => <option key={m.idmaterial} value={m.idmaterial}>{m.nombre}</option>)}
          </select>
          <button onClick={agregar} disabled={!add}
            className="shrink-0 px-3 bg-brand text-white rounded-xl text-sm disabled:opacity-50">Agregar</button>
        </div>
      )}

      {total === 0 && (
        <p className="mt-3 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          No se registrará consumo de materiales para esta cita.
        </p>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

      <div className="flex gap-2 mt-5">
        <button onClick={onClose} disabled={saving}
          className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">Cancelar</button>
        <button onClick={confirmar} disabled={saving}
          className="flex-1 px-4 py-2.5 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium">
          {saving ? 'Guardando...' : 'Confirmar realizada'}
        </button>
      </div>
    </>
  )
}