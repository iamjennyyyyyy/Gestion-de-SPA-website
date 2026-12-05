import CrudPage from '../../components/CrudPage'
import { useApi } from '../../hooks/useApi'
import { ci, minLen, nombreCompleto, telefono } from '../../lib/validators'

const check = (v) => v
  ? <i className="fa-solid fa-check text-emerald-500" />
  : <i className="fa-solid fa-xmark text-gray-300" />

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'DNI', render: (r) => r.dni },
  { header: 'Teléfono', render: (r) => r.telefono },
  { header: 'Especialidad', render: (r) => r.especialidad },
  { header: 'Fijo', render: (r) => check(r.esfijo) },
  { header: 'Distrito', render: (r) => r.distritonombre ?? '-' },
  { header: 'Áreas', render: (r) => r.areas || '-' },
  { header: 'Horas', render: (r) => `${r.horastrabajo} h` },
]

export default function Empleados() {
  const { data: distritos } = useApi('/api/distritos')
  const fields = [
    { name: 'nombre', label: 'Nombre completo', type: 'text', required: true, charset: 'letters', maxLength: 100, validate: nombreCompleto },
    { name: 'dni', label: 'DNI (11 dígitos)', type: 'text', required: true, charset: 'digits', maxLength: 11, inputMode: 'numeric', validate: ci },
    { name: 'telefono', label: 'Teléfono', type: 'tel', required: true, charset: 'phone', maxLength: 15, inputMode: 'tel', validate: telefono(7, 10) },
    { name: 'especialidad', label: 'Especialidad', type: 'text', required: true, validate: minLen(3) },
    { name: 'direccion', label: 'Dirección', type: 'text', required: true, validate: minLen(3) },
    { name: 'horastrabajo', label: 'Horas semanales', type: 'number', required: true, min: 1, max: 40 },
    { name: 'iddistrito', label: 'Distrito', type: 'select', required: true,
      options: (distritos ?? []).map((d) => ({ value: d.iddistrito, label: d.nombre })) },
    { name: 'esfijo', label: 'Empleado fijo', type: 'checkbox',
      hint: 'Al desmarcarlo se quitan sus asignaciones como fijo de tratamientos.' },
  ]
  return (
    <CrudPage endpoint="/api/empleados" idField="idempleado" entity="empleado"
      columns={columns} fields={fields}
      searchable={(r) => `${r.nombre} ${r.dni} ${r.especialidad}`} />
  )
}