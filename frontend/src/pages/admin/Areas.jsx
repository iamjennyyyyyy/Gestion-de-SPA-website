import CrudPage from '../../components/CrudPage'
import RelationList from '../../components/RelationList'
import { migrateDelete } from '../../components/MigrateDeleteDialog'
import { api } from '../../lib/api'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'Empleados fijos', render: (r) => r.cantidadpersonalfijo },
]
const fields = [{ name: 'nombre', label: 'Nombre', type: 'text', required: true }]

const renderDelete = migrateDelete({
  endpoint: '/api/areas', idField: 'idarea', nameOf: (a) => a.nombre,
  entity: 'área', done: 'Área eliminada',
  selectLabel: 'Mover categorías y empleados a',
  message: (a) => `Se eliminará "${a.nombre}". Si tiene categorías, elige el área a la que pasan (sus empleados van con ellas). Sin destino, solo se elimina si no tiene categorías.`,
})

export default function Areas() {
  return (
    <CrudPage endpoint="/api/areas" idField="idarea" entity="área" feminine
      columns={columns} fields={fields} renderDelete={renderDelete}
      renderExpanded={(row, { reload }) => <AreaPanel area={row} reload={reload} />} />
  )
}

function AreaPanel({ area, reload }) {
  const id = area.idarea
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <RelationList title="Empleados" icon="fa-user-tie"
        url={`/api/areas/${id}/empleados-todos`} itemKey={(e) => e.idempleado}
        empty="Sin empleados asignados" onChange={reload}
        renderItem={(e) => (
          <>
            <span className="font-medium text-ink">{e.nombre}</span>
            <span className={`ml-2 text-xs ${e.esfijo ? 'text-emerald-600' : 'text-amber-500'}`}>
              {e.esfijo ? 'Fijo' : 'Suplente'}
            </span>
          </>
        )}
        add={{
          title: 'Agregar empleado', url: '/api/empleados', done: 'Empleado asignado',
          buildFields: (todos, actuales) => [{
            name: 'idempleado', label: 'Empleado', type: 'select', required: true,
            options: todos
              .filter((e) => !actuales.some((a) => a.idempleado === e.idempleado))
              .map((e) => ({ value: e.idempleado, label: e.nombre })),
          }],
          submit: ({ idempleado }) => api.post(`/api/areas/${id}/empleados/${idempleado}`),
        }}
        remove={{
          title: 'Quitar empleado', done: 'Empleado quitado del área',
          message: (e) => `¿Quitar a ${e.nombre} del área ${area.nombre}?`,
          submit: (e) => api.del(`/api/areas/${id}/empleados/${e.idempleado}`),
        }} />

      <RelationList title="Categorías" icon="fa-tags"
        url={`/api/categorias/area/${id}`} itemKey={(c) => c.idcategoria}
        empty="Sin categorías (se asignan desde Categorías)"
        renderItem={(c) => c.categorianombre} />
    </div>
  )
}