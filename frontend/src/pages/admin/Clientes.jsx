import CrudPage from '../../components/CrudPage'
import { clienteFields as fields } from '../../config/clienteFields'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'CI', render: (r) => r.ci },
  { header: 'Teléfono', render: (r) => r.telefono || '-' },
  { header: 'Email', render: (r) => r.email || '-' },
]

export default function Clientes() {
  return (
    <CrudPage endpoint="/api/clientes" idField="idcliente" entity="cliente"
      columns={columns} fields={fields} paginated
      searchable={(r) => `${r.nombre} ${r.ci}`} />
  )
}