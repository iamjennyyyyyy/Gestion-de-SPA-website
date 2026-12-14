
import { useState } from 'react'
import Modal from './Modal'
import ClienteSelect from './ClienteSelect'
import EmpleadoSelect from './EmpleadoSelect'
import { Async } from './ui'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { horasPara, addDays, money, todayStr } from '../lib/format'
import Field from './Field'
import { inputCls, inputErrCls } from '../lib/styles'

const aMin = (h) => {
  const [a, b] = h.split(':').map(Number)
  return a * 60 + b
}

export default function VenderPaquete({ paquete, onClose, onSold }) {
  const { data, loading, error, reload } = useApi(
    `/api/paquetes/${paquete.idpaquete}/tratamientos`
  )

  return (
    <Modal title={`Vender ${paquete.paquetenombre}`} onClose={onClose} wide>
      <h3 className="text-lg font-semibold text-ink mb-1">
        <i className="fa-solid fa-gift text-amber-500 mr-2" />
        Vender: {paquete.paquetenombre}
      </h3>

      <p className="text-sm text-muted mb-4">
        Precio del paquete:{' '}
        <b className="text-brand">{money(paquete.precio)}</b>
      </p>

      <Async loading={loading} error={error} onRetry={reload}>
        <Form
          key={(data ?? []).map((t) => t.idtratamiento).join('-')}
          paquete={paquete}
          trats={data}
          onSold={onSold}
          onClose={onClose}
        />
      </Async>
    </Modal>
  )
}

function initialRows(trats) {
  let d = addDays(todayStr(), 1)

  return trats.map(() => {
    while (new Date(d + 'T00:00:00').getDay() === 0) {
      d = addDays(d, 1)
    }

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
  const [tried, setTried] = useState(false)

  const setRow = (i, k, v) =>
    setRows((l) =>
      l.map((r, j) => (j === i ? { ...r, [k]: v } : r))
    )

  if (!trats.length) {
    return (
      <p className="text-sm text-muted">
        Este paquete no tiene tratamientos. Agrégalos desde Admin → Paquetes.
      </p>
    )
  }

  // Conflicto con otra fila de este mismo formulario
  // (esas citas aún no existen en la BD)
  const busyFor = (i) => (idemp) => {
    for (let j = 0; j < rows.length; j++) {
      if (
        j === i ||
        String(rows[j].idempleado) !== String(idemp) ||
        rows[j].fecha !== rows[i].fecha
      ) continue

      const di = trats[i].duracion
      const dj = trats[j].duracion

      if (
        aMin(rows[i].hora) < aMin(rows[j].hora) + dj &&
        aMin(rows[j].hora) < aMin(rows[i].hora) + di
      ) {
        return `ya asignado al tratamiento ${j + 1}`
      }
    }

    return null
  }

  const errs = rows.map((r, i) => ({
    fecha: r.fecha ? '' : 'Indica la fecha',
    idempleado: r.idempleado
      ? (busyFor(i)(r.idempleado) ? 'Empleado ocupado a esa hora' : '')
      : 'Selecciona un empleado',
  }))

  const hayErrores = !cliente || errs.some(
    (e) => e.fecha || e.idempleado
  )

  async function submit(e) {
    e.preventDefault()
    setTried(true)

    if (hayErrores) return

    setError('')
    setSaving(true)

    try {
      await api.post('/api/paquetes-vendidos/vender', {
        idpaquete: paquete.idpaquete,
        idcliente: cliente.idcliente,
        citas: trats.map((t, i) => ({
          idtratamiento: t.idtratamiento,
          fecha: rows[i].fecha,
          hora: rows[i].hora,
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

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field
        label="Cliente"
        required
        error={tried && !cliente ? 'Selecciona un cliente' : ''}
      >
        <ClienteSelect
          value={cliente}
          onChange={setCliente}
          allowCreate
        />
      </Field>

      <div className="border-t border-line pt-4">
        <p className="text-sm font-semibold text-ink mb-1">
          Agenda de citas
        </p>

        <p className="text-xs text-muted mb-3">
          Las citas deben caer dentro de los 30 días posteriores a la compra.
        </p>

        <div className="space-y-4">
          {trats.map((t, i) => (
            <div
              key={t.idtratamiento}
              className="p-3 bg-slate-50 rounded-xl border border-line"
            >
              <p className="text-sm font-medium text-ink mb-2">
                {i + 1}. {t.tratamientonombre}{' '}
                <span className="text-xs text-muted">
                  · {t.duracion} min
                </span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Field
                  label="Fecha"
                  required
                  error={tried ? errs[i].fecha : ''}
                >
                  <input
                    type="date"
                    className={
                      tried && errs[i].fecha
                        ? inputErrCls
                        : inputCls
                    }
                    value={rows[i].fecha}
                    min={todayStr()}
                    max={addDays(todayStr(), 30)}
                    onChange={(e) =>
                      setRow(i, 'fecha', e.target.value)
                    }
                  />
                </Field>

                <Field label="Hora" required>
                  <select
                    className={inputCls}
                    value={rows[i].hora}
                    onChange={(e) =>
                      setRow(i, 'hora', e.target.value)
                    }
                  >
                    {horasPara(t.duracion).map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field
                  label="Empleado"
                  required
                  error={tried ? errs[i].idempleado : ''}
                >
                  <EmpleadoSelect
                    idtratamiento={t.idtratamiento}
                    fecha={rows[i].fecha}
                    hora={rows[i].hora}
                    extraBusy={busyFor(i)}
                    value={rows[i].idempleado}
                    invalid={Boolean(
                      tried && errs[i].idempleado
                    )}
                    onChange={(v) =>
                      setRow(i, 'idempleado', v)
                    }
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
        >
          {error}
        </p>
      )}

      <div className="flex gap-2">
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
          {saving ? 'Registrando...' : 'Registrar venta y citas'}
        </button>
      </div>
    </form>
  )
}
