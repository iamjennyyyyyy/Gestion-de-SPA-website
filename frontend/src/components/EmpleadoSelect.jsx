import { useApi } from '../hooks/useApi'
import { inputCls } from '../lib/styles'

function Options({ idtratamiento, value, onChange, className }) {
  const { data, loading, error } = useApi(`/api/tratamientos/${idtratamiento}/empleados-disponibles`)
  const fijos = data?.fijos ?? []
  const suplentes = data?.suplentes ?? []
  return (
    <select required className={className} value={value} onChange={(e) => onChange(e.target.value)}
      disabled={loading || !!error}>
      <option value="">{loading ? 'Cargando...' : error ? 'Error al cargar' : 'Seleccionar empleado'}</option>
      {fijos.length > 0 && (
        <optgroup label="Fijos del tratamiento">
          {fijos.map((e) => <option key={e.idempleado} value={e.idempleado}>{e.nombre}</option>)}
        </optgroup>
      )}
      {suplentes.length > 0 && (
        <optgroup label="Suplentes del área">
          {suplentes.map((e) => <option key={e.idempleado} value={e.idempleado}>{e.nombre}</option>)}
        </optgroup>
      )}
    </select>
  )
}

export default function EmpleadoSelect({ idtratamiento, value, onChange, className = inputCls }) {
  if (!idtratamiento) {
    return <select disabled className={className}><option>Elige un tratamiento primero</option></select>
  }
  return <Options key={idtratamiento} idtratamiento={idtratamiento} value={value} onChange={onChange} className={className} />
}