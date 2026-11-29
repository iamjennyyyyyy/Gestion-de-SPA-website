import { useState } from 'react'
import CrudPage from '../../components/CrudPage'
import RelationList from '../../components/RelationList'
import FormModal from '../../components/FormModal'
import { migrateDelete } from '../../components/MigrateDeleteDialog'
import { useToast } from '../../components/Toast'
import { api } from '../../lib/api'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'Empleados', render: (r) => r.empleados },
]
const fields = [{ name: 'nombre', label: 'Nombre', type: 'text', required: true }]

const renderDelete = migrateDelete({
  endpoint: '/api/distritos', idField: 'iddistrito', nameOf: (d) => d.nombre,
  entity: 'distrito', done: 'Distrito eliminado',
  required: (d) => d.empleados > 0,
  selectLabel: 'Reasignar empleados a',
  message: (d) => d.empleados > 0
    ? `"${d.nombre}" tiene ${d.empleados} empleado(s). Elige el distrito al que pasan.`
    : `Se eliminará "${d.nombre}".`,
})

export default function Distritos() {
  return (
    <CrudPage endpoint="/api/distritos" idField="iddistrito" entity="distrito"
      columns={columns} fields={fields} renderDelete={renderDelete}
      renderExpanded={(row, { data, reload }) => <DistritoPanel distrito={row} todos={data} reload={reload} />} />
  )
}

function DistritoPanel({ distrito, todos, reload }) {
  const id = distrito.iddistrito
  const toast = useToast()
  const [bulk, setBulk] = useState(false)
  const [tick, setTick] = useState(0)
  const options = todos.filter((d) => d.iddistrito !== id).map((d) => ({ value: d.iddistrito, label: d.nombre }))
  const destino = [{ name: 'idDistritoDestino', label: 'Distrito destino', type: 'select', required: true, options }]

  return (
    <div>
      {distrito.empleados > 0 && options.length > 0 && (
        <button onClick={() => setBulk(true)}
          className="mb-3 text-xs text-brand font-medium px-2 py-1 rounded-lg bg-brand-50">
          <i className="fa-solid fa-arrow-right mr-1" />Mover todos
        </button>
      )}

      <RelationList key={tick} title="Empleados" icon="fa-users"
        url={`/api/distritos/${id}/empleados`} itemKey={(e) => e.idempleado}
        empty="No hay empleados en este distrito" onChange={reload}
        renderItem={(e) => (
          <>
            <span className="font-medium text-ink">{e.nombre}</span>
            <span className="block text-xs text-muted">{e.especialidad}</span>
          </>
        )}
        edit={options.length > 0 ? {
          title: `Mover a otro distrito`, label: 'Mover', icon: 'fa-arrow-right',
          fields: destino, done: 'Empleado movido',
          submit: (p, emp) => api.put(`/api/empleados/${emp.idempleado}`, { iddistrito: p.idDistritoDestino }),
        } : undefined} />

      {bulk && (
        <FormModal title="Mover todos los empleados" fields={destino} submitLabel="Mover"
          onSubmit={async (p) => {
            await api.post(`/api/distritos/${id}/empleados/mover`, p)
            toast('Empleados reasignados')
            setTick((t) => t + 1)
            reload()
          }}
          onClose={() => setBulk(false)} />
      )}
    </div>
  )
}