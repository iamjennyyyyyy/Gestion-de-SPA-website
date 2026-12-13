import CrudPage from '../../components/CrudPage'
import { compose, conLetras, minLen } from '../../lib/validators'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  {
    header: 'Stock',
    render: (r) => (
      <span className={`font-semibold break-all ${r.cantidad <= 5 ? 'text-red-500' : ''}`}>{r.cantidad}</span>
    ),
  },
]

const fields = [
  { name: 'nombre', label: 'Nombre', type: 'text', required: true, maxLength: 100, validate: compose(conLetras, minLen(4)) },
  { name: 'cantidad', label: 'Stock', type: 'number', required: true, min: 0, max: 1000000, maxLength: 7 },
]

export default function Materiales() {
  return (
    <CrudPage endpoint="/api/materiales" idField="idmaterial" entity="material"
      columns={columns} fields={fields} />
  )
}