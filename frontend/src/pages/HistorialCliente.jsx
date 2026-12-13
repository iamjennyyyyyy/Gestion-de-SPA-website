import { useState } from 'react'
import { api } from '../lib/api'
import ClienteSelect from '../components/ClienteSelect'
import { addDays, formatDateShort, todayStr } from '../lib/format'

export default function HistorialCliente() {
  const [cliente, setCliente] = useState(null)
  const [desde, setDesde] = useState(addDays(todayStr(), -90))
  const [hasta, setHasta] = useState(todayStr())
  const [res, setRes] = useState(null)

  async function consultar() {
    if (!cliente) return setRes({ error: 'Selecciona un cliente' })
    if (!desde || !hasta) return setRes({ error: 'Indica las fechas de inicio y fin' })
    if (desde > hasta) return setRes({ error: 'La fecha de inicio no puede ser mayor que la de fin' })
    setRes({ loading: true })
    try {
      const [e, s] = await Promise.all([
        api.get(`/api/reportes/empleados-por-cliente/${cliente.idcliente}`),
        api.get(`/api/reportes/servicios-cliente/${cliente.idcliente}?fechaInicio=${desde}&fechaFin=${hasta}`),
      ])
      setRes({ empleados: e.data, servicios: s.data })
    } catch (err) {
      setRes({ error: err.message })
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
      <h4 className="font-semibold text-ink mb-3"><i className="fa-solid fa-user-clock text-brand mr-2" />Historial de cliente</h4>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
        <div className="md:col-span-5"><ClienteSelect value={cliente} onChange={(c) => { setCliente(c); setRes(null) }} /></div>
        <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde"
          className="md:col-span-3 px-3 py-2.5 border border-line rounded-xl text-sm" />
        <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta"
          className="md:col-span-2 px-3 py-2.5 border border-line rounded-xl text-sm" />
        <button onClick={consultar}
          className="md:col-span-2 px-3 py-2.5 bg-brand hover:bg-brand-600 text-white text-sm font-medium rounded-xl">
          Consultar
        </button>
      </div>

      {res?.loading && <p className="text-xs text-muted text-center py-4">Cargando...</p>}
      {res?.error && <p role="alert" className="text-xs text-red-500 text-center py-4">{res.error}</p>}

      {res?.empleados && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Empleados que lo atendieron ({res.empleados.length})
            </p>
            <ul className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {res.empleados.map((r, i) => (
                <li key={i} className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-line text-xs">
                  <i className="fa-solid fa-user-tie text-brand" /><span className="font-medium text-ink">{r.nombre}</span>
                </li>
              ))}
              {res.empleados.length === 0 && <li className="text-xs text-muted py-2">Sin resultados</li>}
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
              Servicios ({res.servicios.length})
            </p>
            <div className="max-h-96 overflow-y-auto rounded-xl border border-line">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  {res.servicios.map((r, i) => (
                    <tr key={i}>
                      <td className="py-2 px-3 text-muted whitespace-nowrap">{formatDateShort(r.fecha_servicio)}</td>
                      <td className="py-2 px-3 font-medium text-ink">{r.nombre_servicio}</td>
                      <td className="py-2 px-3 text-brand font-semibold text-right">
                        {r.tipo_servicio === 'PAQUETE' ? 'Paquete' : 'Tratamiento'}
                      </td>
                    </tr>
                  ))}
                  {res.servicios.length === 0 && <tr><td className="py-3 px-3 text-muted">Sin resultados</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}