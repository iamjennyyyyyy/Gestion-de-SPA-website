import { useState } from 'react'
import CrudPage from '../../components/CrudPage'
import RelationList from '../../components/RelationList'
import Modal from '../../components/Modal'
import FormModal from '../../components/FormModal'
import { Async } from '../../components/ui'
import { useToast } from '../../components/Toast'
import { useApi } from '../../hooks/useApi'
import { api } from '../../lib/api'
import { money } from '../../lib/format'
import { multiple, nombreLetras } from '../../lib/validators'

const columns = [
  { header: 'Nombre', render: (r) => r.nombre },
  { header: 'Categoría', render: (r) => r.categorianombre ?? '-' },
  { header: 'Precio', render: (r) => money(r.precio) },
  { header: 'Duración', render: (r) => `${r.duracion} min` },
]

export default function TratamientosAdmin() {
  const { data: categorias } = useApi('/api/categorias')
  const fields = [
    { name: 'nombre', label: 'Nombre', type: 'text', required: true, charset: 'letters', maxLength: 100, validate: nombreLetras(4) },
    { name: 'descripcion', label: 'Descripción', type: 'textarea', maxLength: 500 },
    { name: 'idcategoria', label: 'Categoría', type: 'select', required: true,
      options: (categorias ?? []).map((c) => ({ value: c.idcategoria, label: c.categorianombre })) },
    { name: 'precio', label: 'Precio', type: 'number', required: true, min: 0.01, max: 1000, step: '0.01' },
    { name: 'duracion', label: 'Duración (min, múltiplo de 15)', type: 'number', required: true, min: 15, max: 240, step: 15, validate: multiple(15) },
  ]
  return (
    <CrudPage endpoint="/api/tratamientos" idField="idtratamiento" entity="tratamiento"
      columns={columns} fields={fields}
      deleteMessage="No se puede eliminar si tiene citas pendientes. Dejará de aparecer en los listados, pero se conserva para el historial y los reportes. Sus empleados fijos se desasignan y quien se quede sin tratamientos fijos dejará de ser fijo."
      searchable={(r) => `${r.nombre} ${r.categorianombre ?? ''}`}
      renderExpanded={(row) => <TratamientoPanel tratamiento={row} />} />
  )
}

// Se muestra cuando un empleado se queda sin tratamientos fijos
function OfertaSuplente({ empleado, onClose }) {
  const toast = useToast()
  const areas = useApi('/api/areas')
  const mias = useApi(`/api/areas/empleado/${empleado.idempleado}/areas`)

  if (areas.loading || mias.loading || areas.error || mias.error) {
    return (
      <Modal title="Asignar como suplente" onClose={onClose}>
        <Async loading={areas.loading || mias.loading} error={areas.error || mias.error}
          onRetry={() => { areas.reload(); mias.reload() }}>{null}</Async>
      </Modal>
    )
  }

  const propias = new Set((mias.data ?? []).map((a) => a.idarea))
  const options = (areas.data ?? [])
    .filter((a) => !propias.has(a.idarea))
    .map((a) => ({ value: a.idarea, label: a.nombre }))

  if (options.length === 0) {
    return (
      <Modal title="Asignar como suplente" onClose={onClose}>
        <h3 className="text-lg font-semibold text-ink mb-2">{empleado.nombre} ya no es empleado fijo</h3>
        <p className="text-sm text-muted">No hay otras áreas a las que asignarlo como suplente.</p>
        <button onClick={onClose}
          className="mt-5 w-full px-4 py-2.5 bg-brand hover:bg-brand-600 text-white rounded-xl text-sm font-medium">
          Cerrar
        </button>
      </Modal>
    )
  }

  return (
    <FormModal title={`${empleado.nombre} ya no es empleado fijo`} submitLabel="Asignar como suplente"
      fields={[{ name: 'idarea', label: '¿Asignarlo como suplente de otra área?', type: 'select', required: true,
        options, hint: 'Opcional: cancela si no quieres asignarlo a otra área.' }]}
      onSubmit={async ({ idarea }) => {
        await api.post(`/api/areas/${idarea}/empleados/${empleado.idempleado}`)
        toast('Empleado asignado como suplente')
      }}
      onClose={onClose} />
  )
}

function TratamientoPanel({ tratamiento }) {
  const id = tratamiento.idtratamiento
  const [oferta, setOferta] = useState(null)
  return (
    <>
      <div className="grid md:grid-cols-2 gap-5">
        <RelationList title="Materiales" icon="fa-oil-can"
          url={`/api/tratamientos/${id}/materiales`} itemKey={(m) => m.idmaterial}
          empty="Sin materiales asignados"
          renderItem={(m) => (
            <>
              <span className="font-medium text-ink">{m.nombrematerial}</span>
              <span className="ml-2 text-xs text-muted">x{m.cantidad}</span>
            </>
          )}
          add={{
            title: 'Agregar material', url: '/api/materiales', done: 'Material agregado',
            buildFields: (todos, actuales) => [
              { name: 'idmaterial', label: 'Material', type: 'select', required: true,
                options: todos
                  .filter((m) => !actuales.some((a) => a.idmaterial === m.idmaterial))
                  .map((m) => ({ value: m.idmaterial, label: m.nombre })) },
              { name: 'cantidad', label: 'Cantidad por cita', type: 'number', required: true, min: 1, max: 1000000, maxLength: 7 },
            ],
            submit: ({ idmaterial, cantidad }) =>
              api.post(`/api/tratamientos/${id}/materiales/${idmaterial}`, { cantidad }),
          }}
          edit={{
            title: 'Cantidad por cita', done: 'Cantidad actualizada',
            fields: [{ name: 'cantidad', label: 'Cantidad', type: 'number', required: true, min: 1, max: 1000000, maxLength: 7 }],
            submit: (p, m) => api.patch(`/api/tratamientos/${id}/materiales/${m.idmaterial}`, p),
          }}
          remove={{
            title: 'Quitar material', done: 'Material quitado',
            message: (m) => `¿Quitar "${m.nombrematerial}" del tratamiento?`,
            submit: (m) => api.del(`/api/tratamientos/${id}/materiales/${m.idmaterial}`),
          }} />

        <RelationList title="Empleados fijos" icon="fa-user-tie"
          url={`/api/tratamientos/${id}/empleados-fijos`} itemKey={(e) => e.idempleado}
          empty="Sin empleados fijos"
          renderItem={(e) => e.nombre}
          add={{
            title: 'Agregar empleado fijo', url: '/api/empleados', done: 'Empleado asignado como fijo',
            buildFields: (todos, actuales) => [{
              name: 'idempleado', label: 'Empleado', type: 'select', required: true,
              hint: 'Pasará a ser fijo del área de la categoría de este tratamiento.',
              options: todos
                .filter((e) => !actuales.some((a) => a.idempleado === e.idempleado))
                .map((e) => ({ value: e.idempleado, label: e.esfijo ? `${e.nombre} (fijo)` : e.nombre })),
            }],
            submit: ({ idempleado }) => api.post(`/api/tratamientos/${id}/empleados-fijos/${idempleado}`),
          }}
          remove={{
            title: 'Quitar empleado', done: 'Empleado quitado',
            message: (e) => `¿Quitar a ${e.nombre} como fijo de este tratamiento? Si es el único tratamiento fijo que tiene, dejará de ser empleado fijo.`,
            submit: async (e) => {
              const r = await api.del(`/api/tratamientos/${id}/empleados-fijos/${e.idempleado}`)
              if (r?.data?.dejoDeSerFijo) setOferta(e)
            },
          }} />
      </div>

      {oferta && <OfertaSuplente empleado={oferta} onClose={() => setOferta(null)} />}
    </>
  )
}