import CrudPage from '../../components/CrudPage'
import RelationList from '../../components/RelationList'
import { useToast } from '../../components/Toast'
import { api } from '../../lib/api'
import { money } from '../../lib/format'

const columns = [
  { header: 'Nombre', render: (r) => r.paquetenombre },
  { header: 'Precio', render: (r) => money(r.precio) },
  { header: 'Duración', render: (r) => (r.duraciontotal ? `${r.duraciontotal} min` : '-') },
]
const fields = [
  { name: 'nombre', label: 'Nombre', type: 'text', required: true },
  { name: 'precio', label: 'Precio', type: 'number', required: true, min: 0.01, max: 10000, step: '0.01' },
  { name: 'duraciontotal', label: 'Duración total (min)', type: 'number', required: true, min: 1, max: 480 },
]

export default function PaquetesAdmin() {
  return (
    <CrudPage endpoint="/api/paquetes" idField="idpaquete" entity="paquete"
      columns={columns} fields={fields}
      toForm={(r) => ({ ...r, nombre: r.paquetenombre })}
      searchable={(r) => r.paquetenombre}
      renderExpanded={(row, { reload }) => <PaquetePanel paquete={row} reload={reload} />} />
  )
}

function PaquetePanel({ paquete, reload }) {
  const id = paquete.idpaquete
  const toast = useToast()

  async function ajustar(suma) {
    try {
      await api.put(`/api/paquetes/${id}`, { duraciontotal: suma })
      toast('Duración actualizada')
      reload()
    } catch (e) {
      toast(e.message, false)
    }
  }

  return (
    <RelationList title="Tratamientos incluidos" icon="fa-spa"
      url={`/api/paquetes/${id}/tratamientos`} itemKey={(t) => t.idtratamiento}
      empty="Este paquete no tiene tratamientos"
      renderItem={(t) => (
        <>
          <span className="font-medium text-ink">{t.tratamientonombre}</span>
          <span className="block text-xs text-muted">{t.categorianombre} · {t.duracion} min · {money(t.precio)}</span>
        </>
      )}
      add={{
        title: 'Agregar tratamiento', url: '/api/tratamientos', done: 'Tratamiento agregado',
        buildFields: (todos, actuales) => [{
          name: 'idtratamiento', label: 'Tratamiento', type: 'select', required: true,
          options: todos
            .filter((t) => !actuales.some((a) => a.idtratamiento === t.idtratamiento))
            .map((t) => ({ value: t.idtratamiento, label: `${t.nombre} (${money(t.precio)})` })),
        }],
        submit: ({ idtratamiento }) => api.post(`/api/paquetes/${id}/tratamientos/${idtratamiento}`),
      }}
      remove={{
        title: 'Quitar tratamiento', done: 'Tratamiento quitado',
        message: (t) => `¿Quitar "${t.tratamientonombre}" del paquete?`,
        submit: (t) => api.del(`/api/paquetes/${id}/tratamientos/${t.idtratamiento}`),
      }}
      footer={(items) => {
        const duracion = items.reduce((s, t) => s + Number(t.duracion || 0), 0)
        const suelto = items.reduce((s, t) => s + Number(t.precio || 0), 0)
        return (
          <div className="mt-3 text-xs text-muted space-y-1">
            <p>Por separado: <b>{money(suelto)}</b> · Paquete: <b>{money(paquete.precio)}</b></p>
            <p>Tratamientos suman <b>{duracion} min</b> · Duración del paquete: <b>{paquete.duraciontotal ?? '-'} min</b></p>
            {duracion > 0 && duracion !== paquete.duraciontotal && (
              <button onClick={() => ajustar(duracion)} className="text-brand font-medium">
                Ajustar duración total a {duracion} min
              </button>
            )}
          </div>
        )
      }} />
  )
}