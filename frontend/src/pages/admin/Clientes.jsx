import CrudPage from '../../components/CrudPage'
import { clienteFields } from '../../config/clienteFields'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'CI', render: (r) => r.ci },
  { header: 'Teléfono', render: (r) => r.telefono || '-' },
  { header: 'Email', render: (r) => r.email || '-' },
]
const fields = {clienteFields};

export default function Clientes() {
  return (
    <CrudPage endpoint="/api/clientes" idField="idcliente" entity="cliente"
      columns={columns} fields={fields}
      searchable={(r) => `${r.nombre} ${r.ci}`} />
  )
}