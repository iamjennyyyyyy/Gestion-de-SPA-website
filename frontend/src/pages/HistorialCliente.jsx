import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import ClienteSelect from '../components/ClienteSelect'
import Pagination from '../components/Pagination'
import { addDays, formatDateShort, todayStr } from '../lib/format'

const PAGE_SIZE = 10

export default function HistorialCliente() {
  const [cliente, setCliente] = useState(null)
  const [desde, setDesde] = useState(addDays(todayStr(), -90))
  const [hasta, setHasta] = useState(todayStr())
  const [consulta, setConsulta] = useState(null)
  const [error, setError] = useState('')

  function consultar() {
    if (!cliente) return setError('Selecciona un cliente')
    if (!desde || !hasta) return setError('Indica las fechas de inicio y fin')
    if (desde > hasta) return setError('La fecha de inicio no puede ser mayor que la de fin')
    setError('')
    // `n` fuerza una consulta nueva (y vuelve a la página 1) aunque los datos sean los mismos
    setConsulta({ idcliente: cliente.idcliente, desde, hasta, n: (consulta?.n ?? 0) + 1 })
  }

  return (
    <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
      <h4 className="font-semibold text-ink mb-3"><i className="fa-solid fa-user-clock text-brand mr-2" />Historial de cliente</h4>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
        <div className="md:col-span-5">
          <ClienteSelect value={cliente} onChange={(c) => { setCliente(c); setConsulta(null); setError('') }} />
        </div>
        <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde"
          className="md:col-span-3 px-3 py-2.5 border border-line rounded-xl text-sm" />
        <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta"
          className="md:col-span-2 px-3 py-2.5 border border-line rounded-xl text-sm" />
        <button onClick={consultar}
          className="md:col-span-2 px-3 py-2.5 bg-brand hover:bg-brand-600 text-white text-sm font-medium rounded-xl">
          Consultar
        </button>
      </div>

      {error && <p role="alert" className="text-xs text-red-500 text-center py-4">{error}</p>}
      {consulta && <Resultados key={consulta.n} {...consulta} />}
    </section>
  )
}

function Resultados({ idcliente, desde, hasta }) {
  const [pe, setPe] = useState(1)
  const [ps, setPs] = useState(1)
  const emp = useApi(`/api/reportes/empleados-por-cliente/${idcliente}?page=${pe}&limit=${PAGE_SIZE}`)
  const srv = useApi(
    `/api/reportes/servicios-cliente/${idcliente}?fechaInicio=${desde}&fechaFin=${hasta}&page=${ps}&limit=${PAGE_SIZE}`,
  )

  if (emp.loading || srv.loading) return <p className="text-xs text-muted text-center py-4">Cargando...</p>
  const err = emp.error || srv.error
  if (err) return <p role="alert" className="text-xs text-red-500 text-center py-4">{err}</p>

  const empleados = emp.data ?? []
  const servicios = srv.data ?? []

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
      <div>
        <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
          Empleados que lo atendieron ({emp.meta?.total ?? empleados.length})
        </p>
        <ul className="space-y-1.5">
          {empleados.map((r, i) => (
            <li key={i} className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-line text-xs">
              <i className="fa-solid fa-user-tie text-brand" /><span className="font-medium text-ink">{r.nombre}</span>
            </li>
          ))}
          {empleados.length === 0 && <li className="text-xs text-muted py-2">Sin resultados</li>}
        </ul>
        <Pagination meta={emp.meta} onPage={setPe} />
      </div>

      <div>
        <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
          Servicios ({srv.meta?.total ?? servicios.length})
        </p>
        <div className="rounded-xl border border-line overflow-x-auto">
          <table className="w-full text-xs">
            <tbody className="divide-y divide-slate-100">
              {servicios.map((r, i) => (
                <tr key={i}>
                  <td className="py-2 px-3 text-muted whitespace-nowrap">{formatDateShort(r.fecha_servicio)}</td>
                  <td className="py-2 px-3 font-medium text-ink">{r.nombre_servicio}</td>
                  <td className="py-2 px-3 text-brand font-semibold text-right">
                    {r.tipo_servicio === 'PAQUETE' ? 'Paquete' : 'Tratamiento'}
                  </td>
                </tr>
              ))}
              {servicios.length === 0 && <tr><td className="py-3 px-3 text-muted">Sin resultados</td></tr>}
            </tbody>
          </table>
        </div>
        <Pagination meta={srv.meta} onPage={setPs} />
      </div>
    </div>
  )
}