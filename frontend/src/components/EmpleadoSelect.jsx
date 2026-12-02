import { useEffect } from 'react'
import { useApi } from '../hooks/useApi'
import { inputCls, inputErrCls } from '../lib/styles'

function Options({ idtratamiento, fecha, hora, excluir, extraBusy, value, onChange, className }) {
  const qs = new URLSearchParams()
  if (fecha && hora) { qs.set('fecha', fecha); qs.set('hora', hora); if (excluir) qs.set('excluir', excluir) }
  const { data, loading, error } = useApi(`/api/tratamientos/${idtratamiento}/empleados-disponibles?${qs}`)
  const fijos = data?.fijos ?? []
  const suplentes = data?.suplentes ?? []
  const busy = (e) => (e.ocupado ? `ocupado ${e.ocupado.desde}–${e.ocupado.hasta}` : extraBusy?.(e.idempleado) ?? null)

  // Si el empleado elegido pasa a estar ocupado al cambiar fecha u hora, se deselecciona
  useEffect(() => {
    const sel = [...fijos, ...suplentes].find((e) => String(e.idempleado) === String(value))
    if (sel && busy(sel)) onChange('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const opt = (e) => {
    const b = busy(e)
    return <option key={e.idempleado} value={e.idempleado} disabled={!!b}>{e.nombre}{b ? ` (${b})` : ''}</option>
  }
  return (
    <select className={className} value={value} onChange={(e) => onChange(e.target.value)} disabled={loading || !!error}>
      <option value="">{loading ? 'Cargando...' : error ? 'Error al cargar' : 'Seleccionar empleado'}</option>
      {fijos.length > 0 && <optgroup label="Fijos del tratamiento">{fijos.map(opt)}</optgroup>}
      {suplentes.length > 0 && <optgroup label="Suplentes del área">{suplentes.map(opt)}</optgroup>}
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