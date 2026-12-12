
import { useState } from 'react'
import Modal from './Modal'
import ClienteSelect from './ClienteSelect'
import EmpleadoSelect from './EmpleadoSelect'
import { Async } from './ui'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { horasPara, money, todayStr } from '../lib/format'
import Field from './Field'
import { inputCls, inputErrCls } from '../lib/styles'

export default function CitaFormModal({ cita, onSaved, onClose }) {
  const { data: trats, loading, error, reload } = useApi('/api/tratamientos')

  return (
    <Modal title={cita ? 'Editar cita' : 'Agendar cita'} onClose={onClose}>
      <h3 className="text-lg font-semibold text-ink mb-5">
        {cita ? 'Editar cita' : 'Agendar cita'}
      </h3>

      <Async loading={loading} error={error} onRetry={reload}>
        <Form
          cita={cita}
          trats={trats}
          onSaved={onSaved}
          onClose={onClose}
        />
      </Async>
    </Modal>
  )
}

function Form({ cita, trats, onSaved, onClose }) {
  const dePaquete = Boolean(cita?.idpaquetevendido)

  const [cliente, setCliente] = useState(
    cita
      ? { idcliente: cita.idcliente, nombre: cita.clientenombre }
      : null
  )

  const [f, setF] = useState({
    idtratamiento: cita ? String(cita.idtratamiento) : '',
    idempleado: cita ? String(cita.idempleado) : '',
    fecha: cita ? cita.fecha : todayStr(),
    hora: cita ? cita.hora.slice(0, 5) : '10:00',
    observaciones: cita?.observaciones ?? '',
  })

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [tried, setTried] = useState(false)
  const [touched, setTouched] = useState({})

  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))

  const tr = trats.find(
    (t) => String(t.idtratamiento) === f.idtratamiento
  )

  const fechaCambio = !cita || f.fecha !== cita.fecha

  const errors = {
    cliente: cliente ? '' : 'Selecciona un cliente',
    idtratamiento: f.idtratamiento ? '' : 'Selecciona un tratamiento',
    idempleado: f.idempleado ? '' : 'Selecciona un empleado',

    fecha: !f.fecha
      ? 'Indica la fecha'
      : fechaCambio && f.fecha < todayStr()
        ? 'No puede ser una fecha pasada'
        : fechaCambio && new Date(f.fecha + 'T00:00:00').getDay() === 0
          ? 'No se atiende los domingos'
          : '',

    hora: tr && !horasPara(tr.duracion).includes(f.hora)
      ? 'Debe terminar a las 18:00 como máximo'
      : '',
  }

  const show = (k) => ((touched[k] || tried) ? errors[k] : '')
  const cls = (k) => (show(k) ? inputErrCls : inputCls)

  async function submit(e) {
    e.preventDefault()
    setTried(true)

    if (Object.values(errors).some(Boolean)) return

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
          idcliente: cita.idcliente,
          idtratamiento: cita.idtratamiento,
          idempleado: cita.idempleado,
          fecha: cita.fecha,
          hora: cita.hora.slice(0, 5),
          observaciones: cita.observaciones ?? '',
        }

        const diff = Object.fromEntries(
          Object.entries(next).filter(([k, v]) => v !== before[k])
        )

        if (Object.keys(diff).length) {
          await api.put(`/api/citas/${cita.idcita}`, diff)
        }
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

  return (
    <form onSubmit={submit} noValidate className="space-y-3.5">

      <Field
        label="Cliente"
        required
        error={tried ? errors.cliente : ''}
      >
        <ClienteSelect
          value={cliente}
          onChange={setCliente}
          allowCreate
          disabled={dePaquete}
        />
      </Field>

      <Field
        label="Tratamiento"
        htmlFor="c-trat"
        required
        error={show('idtratamiento')}
        hint={`Precio: ${
          dePaquete
            ? `incluida en ${cita.paquetenombre ?? 'el paquete'}`
            : tr
              ? money(tr.precio)
              : '-'
        }`}
      >
        <select
          id="c-trat"
          className={cls('idtratamiento')}
          value={f.idtratamiento}
          disabled={dePaquete}
          onBlur={blur('idtratamiento')}
          onChange={(e) => {
            const t = trats.find(
              (x) => String(x.idtratamiento) === e.target.value
            )

            setF((s) => ({
              ...s,
              idtratamiento: e.target.value,
              idempleado: '',
              hora: horasPara(t?.duracion).includes(s.hora)
                ? s.hora
                : horasPara(t?.duracion).at(-1) ?? s.hora,
            }))
          }}
        >
          <option value="">Seleccionar...</option>

          {trats.map((t) => (
            <option key={t.idtratamiento} value={t.idtratamiento}>
              {t.nombre}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Fecha"
          htmlFor="c-fecha"
          required
          error={show('fecha')}
        >
          <input
            id="c-fecha"
            type="date"
            className={cls('fecha')}
            min={fechaCambio ? todayStr() : undefined}
            value={f.fecha}
            onBlur={blur('fecha')}
            onChange={(e) => set('fecha', e.target.value)}
          />
        </Field>

        <Field
          label="Hora"
          htmlFor="c-hora"
          required
          error={show('hora')}
        >
          <select
            id="c-hora"
            className={cls('hora')}
            value={f.hora}
            onBlur={blur('hora')}
            onChange={(e) => set('hora', e.target.value)}
          >
            {horasPara(tr?.duracion).map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field
        label="Empleado"
        required
        error={tried || touched.idempleado ? errors.idempleado : ''}
        hint="Solo se muestran los empleados libres a esa hora."int="Los empleados con otra cita a esa hora aparecen deshabilitados."
      >
        <EmpleadoSelect
          idtratamiento={f.idtratamiento}
          fecha={f.fecha}
          hora={f.hora}
          excluir={cita?.idcita}
          value={f.idempleado}
          invalid={Boolean(tried && errors.idempleado)}
          onChange={(v) => {
            set('idempleado', v)
            setTouched((t) => ({ ...t, idempleado: true }))
          }}
        />
      </Field>

      <Field label="Observaciones" htmlFor="c-obs">
        <textarea
          id="c-obs"
          rows={2}
          maxLength={500}
          className={inputCls}
          value={f.observaciones}
          onChange={(e) => set('observaciones', e.target.value)}
        />
      </Field>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
        >
          {error}
        </p>
      )}

      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={saving}
          className="flex-1 px-4 py-2.5 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium"
        >
          {saving
            ? 'Guardando...'
            : cita
              ? 'Guardar cambios'
              : 'Agendar'}
        </button>
      </div>
    </form>
  )
}
