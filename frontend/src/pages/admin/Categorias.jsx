import CrudPage from '../../components/CrudPage'
import { migrateDelete } from '../../components/MigrateDeleteDialog'
import { useApi } from '../../hooks/useApi'

const columns = [
  { header: 'Nombre', render: (r) => r.categorianombre },
  { header: 'Área', render: (r) => r.areanombre },
]

const renderDelete = migrateDelete({
  endpoint: '/api/categorias', idField: 'idcategoria', nameOf: (c) => c.categorianombre,
  entity: 'categoría', done: 'Categoría eliminada',
  selectLabel: 'Mover tratamientos a',
  message: (c) => `Se eliminará "${c.categorianombre}". Si tiene tratamientos, elige la categoría a la que pasan. Sin destino, solo se elimina si no tiene tratamientos.`,
})

export default function Categorias() {
  const { data: areas } = useApi('/api/areas')
  const fields = [
    { name: 'nombre', label: 'Nombre', type: 'text', required: true },
    { name: 'idarea', label: 'Área', type: 'select', required: true,
      options: (areas ?? []).map((a) => ({ value: a.idarea, label: a.nombre })) },
  ]
  return (
    <CrudPage endpoint="/api/categorias" idField="idcategoria" entity="categoría" feminine
      columns={columns} fields={fields} renderDelete={renderDelete} />
  )
}