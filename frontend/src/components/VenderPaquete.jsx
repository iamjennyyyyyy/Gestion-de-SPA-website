import { useState } from 'react'
import Modal from './Modal'
import ClienteSelect from './ClienteSelect'
import EmpleadoSelect from './EmpleadoSelect'
import { Async } from './ui'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { inputCls } from '../lib/styles'
import { HORAS, addDays, money, todayStr } from '../lib/format'

export default function VenderPaquete({ paquete, onClose, onSold }) {
  const { data, loading, error, reload } = useApi(`/api/paquetes/${paquete.idpaquete}/tratamientos`)
  return (
    <Modal title={`Vender ${paquete.paquetenombre}`} onClose={onClose} wide>
      <h3 className="text-lg font-semibold text-ink mb-1">
        <i className="fa-solid fa-gift text-amber-500 mr-2" />Vender: {paquete.paquetenombre}
      </h3>
      <p className="text-sm text-muted mb-4">Precio del paquete: <b className="text-brand">{money(paquete.precio)}</b></p>
      <Async loading={loading} error={error} onRetry={reload}>
        <Form paquete={paquete} trats={data} onSold={onSold} onClose={onClose} />
      </Async>
    </Modal>
  )
}

function initialRows(trats) {
  let d = addDays(todayStr(), 1)
  return trats.map(() => {
    while (new Date(d + 'T00:00:00').getDay() === 0) d = addDays(d, 1) // saltar domingos
    const row = { fecha: d, hora: '10:00', idempleado: '' }
    d = addDays(d, 1)
    return row
  })
}

function Form({ paquete, trats, onSold, onClose }) {
  const [cliente, setCliente] = useState(null)
  const [rows, setRows] = useState(() => initialRows(trats))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const setRow = (i, k, v) => setRows((l) => l.map((r, j) => (j === i ? { ...r, [k]: v } : r)))

  if (!trats.length) {
    return <p className="text-sm text-muted">Este paquete no tiene tratamientos. Agrégalos desde Admin → Paquetes.</p>
  }

  async function submit(e) {
    e.preventDefault()
    if (!cliente) return setError('Selecciona un cliente')
    setError('')
    setSaving(true)
    try {
      await api.post('/api/paquetes-vendidos/vender', {
        idpaquete: paquete.idpaquete,
        idcliente: cliente.idcliente,
        citas: trats.map((t, i) => ({
          idtratamiento: t.idtratamiento, fecha: rows[i].fecha, hora: rows[i].hora,
          idempleado: Number(rows[i].idempleado),
        })),
      })
      onSold(`Paquete vendido y ${trats.length} citas agendadas`)
      onClose()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const label = 'block text-xs font-semibold text-muted mb-1'
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <span className="block text-xs font-semibold text-muted mb-1.5">Cliente *</span>
        <ClienteSelect value={cliente} onChange={setCliente} allowCreate />
      </div>

      <div className="border-t border-line pt-4">
        <p className="text-sm font-semibold text-ink mb-1">Agenda de citas</p>
        <p className="text-xs text-muted mb-3">Las citas deben caer dentro de los 30 días posteriores a la compra.</p>
        <div className="space-y-4">
          {trats.map((t, i) => (
            <div key={t.idtratamiento} className="p-3 bg-slate-50 rounded-xl border border-line">
              <p className="text-sm font-medium text-ink mb-2">
                {i + 1}. {t.tratamientonombre} <span className="text-xs text-muted">· {t.duracion} min</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={label}>Fecha *</label>
                  <input type="date" required className={inputCls} value={rows[i].fecha}
                    min={todayStr()} max={addDays(todayStr(), 30)}
                    onChange={(e) => setRow(i, 'fecha', e.target.value)} />
                </div>
                <div>
                  <label className={label}>Hora *</label>
                  <select required className={inputCls} value={rows[i].hora} onChange={(e) => setRow(i, 'hora', e.target.value)}>
                    {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className={label}>Empleado *</label>
                  <EmpleadoSelect idtratamiento={t.idtratamiento} value={rows[i].idempleado}
                    onChange={(v) => setRow(i, 'idempleado', v)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onClose}
          className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">Cancelar</button>
        <button type="submit" disabled={saving}
          className="flex-1 px-4 py-2.5 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium">
          {saving ? 'Registrando...' : 'Registrar venta y citas'}
        </button>
      </div>
    </form>
  )
}