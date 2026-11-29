import { useState } from 'react'
import Modal from './Modal'
import ClienteSelect from './ClienteSelect'
import EmpleadoSelect from './EmpleadoSelect'
import { Async } from './ui'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { inputCls } from '../lib/styles'
import { HORAS, money, todayStr } from '../lib/format'

export default function CitaFormModal({ cita, onSaved, onClose }) {
  const { data: trats, loading, error, reload } = useApi('/api/tratamientos')
  return (
    <Modal title={cita ? 'Editar cita' : 'Agendar cita'} onClose={onClose}>
      <h3 className="text-lg font-semibold text-ink mb-5">{cita ? 'Editar cita' : 'Agendar cita'}</h3>
      <Async loading={loading} error={error} onRetry={reload}>
        <Form cita={cita} trats={trats} onSaved={onSaved} onClose={onClose} />
      </Async>
    </Modal>
  )
}

function Form({ cita, trats, onSaved, onClose }) {
  const dePaquete = Boolean(cita?.idpaquetevendido)
  const [cliente, setCliente] = useState(cita ? { idcliente: cita.idcliente, nombre: cita.clientenombre } : null)
  const [f, setF] = useState({
    idtratamiento: cita ? String(cita.idtratamiento) : '',
    idempleado: cita ? String(cita.idempleado) : '',
    fecha: cita ? cita.fecha : todayStr(),
    hora: cita ? cita.hora.slice(0, 5) : '10:00',
    observaciones: cita?.observaciones ?? '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const tr = trats.find((t) => String(t.idtratamiento) === f.idtratamiento)

  async function submit(e) {
    e.preventDefault()
    if (!cliente) return setError('Selecciona un cliente')
    const next = {
      idcliente: cliente.idcliente,
      idtratamiento: Number(f.idtratamiento),
      idempleado: Number(f.idempleado),
      fecha: f.fecha,
      hora: f.hora,
      observaciones: f.observaciones.trim(),
    }
    setError('')
    setSaving(true)
    try {
      if (cita) {
        const before = {
          idcliente: cita.idcliente, idtratamiento: cita.idtratamiento, idempleado: cita.idempleado,
          fecha: cita.fecha, hora: cita.hora.slice(0, 5), observaciones: cita.observaciones ?? '',
        }
        const diff = Object.fromEntries(Object.entries(next).filter(([k, v]) => v !== before[k]))
        if (Object.keys(diff).length) await api.put(`/api/citas/${cita.idcita}`, diff)
      } else {
        if (!next.observaciones) delete next.observaciones
        await api.post('/api/citas', next)
      }
      onSaved(cita ? 'Cita actualizada' : 'Cita agendada')
      onClose()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const label = 'block text-xs font-semibold text-muted mb-1.5'
  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div>
        <span className={label}>Cliente *</span>
        <ClienteSelect value={cliente} onChange={setCliente} allowCreate disabled={dePaquete} />
      </div>

      <div>
        <label htmlFor="c-trat" className={label}>Tratamiento *</label>
        <select id="c-trat" required className={inputCls} value={f.idtratamiento} disabled={dePaquete}
          onChange={(e) => setF((s) => ({ ...s, idtratamiento: e.target.value, idempleado: '' }))}>
          <option value="">Seleccionar...</option>
          {trats.map((t) => <option key={t.idtratamiento} value={t.idtratamiento}>{t.nombre}</option>)}
        </select>
        <p className="text-xs text-muted mt-1">
          Precio: {dePaquete ? `incluida en ${cita.paquetenombre ?? 'el paquete'}` : tr ? money(tr.precio) : '-'}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="c-fecha" className={label}>Fecha *</label>
          <input id="c-fecha" type="date" required className={inputCls} min={todayStr()}
            value={f.fecha} onChange={(e) => set('fecha', e.target.value)} />
        </div>
        <div>
          <label htmlFor="c-hora" className={label}>Hora *</label>
          <select id="c-hora" required className={inputCls} value={f.hora} onChange={(e) => set('hora', e.target.value)}>
            {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className={label}>Empleado *</label>
        <EmpleadoSelect idtratamiento={f.idtratamiento} value={f.idempleado} onChange={(v) => set('idempleado', v)} />
      </div>

      <div>
        <label htmlFor="c-obs" className={label}>Observaciones</label>
        <textarea id="c-obs" rows={2} maxLength={500} className={inputCls}
          value={f.observaciones} onChange={(e) => set('observaciones', e.target.value)} />
      </div>

      {error && <p role="alert" className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onClose}
          className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">Cancelar</button>
        <button type="submit" disabled={saving}
          className="flex-1 px-4 py-2.5 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium">
          {saving ? 'Guardando...' : cita ? 'Guardar cambios' : 'Agendar'}
        </button>
      </div>
    </form>
  )
}