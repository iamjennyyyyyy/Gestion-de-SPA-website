import { useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { inputCls, inputErrCls } from '../lib/styles'

function Options({ idtratamiento, fecha, hora, excluir, extraBusy, value, onChange, className }) {
  const qs = new URLSearchParams()
  if (fecha && hora) { qs.set('fecha', fecha); qs.set('hora', hora); if (excluir) qs.set('excluir', excluir) }
  const { data, loading, error } = useApi(`/api/tratamientos/${idtratamiento}/empleados-disponibles?${qs}`)
  const fijos = data?.fijos ?? []
  const suplentes = data?.suplentes ?? []
  // Ocupado: tiene otra cita a esa hora, o ya está asignado en otra fila de este mismo formulario
  const busy = (e) => Boolean(e.ocupado) || Boolean(extraBusy?.(e.idempleado))

  // Si el empleado elegido pasa a estar ocupado al cambiar fecha u hora, se deselecciona
  useEffect(() => {
    const sel = [...fijos, ...suplentes].find((e) => String(e.idempleado) === String(value))
    if (sel && busy(sel)) onChange('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const libresFijos = fijos.filter((e) => !busy(e))
  const libresSuplentes = suplentes.filter((e) => !busy(e))
  const sinLibres = libresFijos.length + libresSuplentes.length === 0
  const opt = (e) => <option key={e.idempleado} value={e.idempleado}>{e.nombre}</option>

  return (
    <select className={className} value={value} onChange={(e) => onChange(e.target.value)} disabled={loading || !!error}>
      <option value="">
        {loading ? 'Cargando...' : error ? 'Error al cargar' : sinLibres ? 'No hay empleados disponibles' : 'Seleccionar empleado'}
      </option>
      {libresFijos.length > 0 && <optgroup label="Fijos del tratamiento">{libresFijos.map(opt)}</optgroup>}
      {libresSuplentes.length > 0 && <optgroup label="Suplentes del área">{libresSuplentes.map(opt)}</optgroup>}
    </select>
  )
}

export default function EmpleadoSelect({ idtratamiento, fecha, hora, excluir, extraBusy, value, onChange, invalid = false }) {
  const className = invalid ? inputErrCls : inputCls
  if (!idtratamiento) {
    return <select disabled className={className}><option>Elige un tratamiento primero</option></select>
  }
  return (
    <Options key={`${idtratamiento}|${fecha}|${hora}|${excluir}`} idtratamiento={idtratamiento} fecha={fecha}
      hora={hora} excluir={excluir} extraBusy={extraBusy} value={value} onChange={onChange} className={className} />
  )
}