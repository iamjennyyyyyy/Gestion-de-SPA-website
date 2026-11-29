import CrudPage from '../../components/CrudPage'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  {
    header: 'Stock',
    render: (r) => (
      <span className={`font-semibold ${r.cantidad <= 5 ? 'text-red-500' : ''}`}>{r.cantidad}</span>
    ),
  },
]

const fields = [
  { name: 'nombre', label: 'Nombre', type: 'text', required: true },
  { name: 'cantidad', label: 'Stock', type: 'number', required: true, min: 0 },
]

export default function Materiales() {
  return (
    <CrudPage endpoint="/api/materiales" idField="idmaterial" entity="material"
      columns={columns} fields={fields} />
  )
}