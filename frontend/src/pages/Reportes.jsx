import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { useVentas } from '../hooks/useVentas'
import { api } from '../lib/api'
import { Async } from '../components/ui'
import ClienteSelect from '../components/ClienteSelect'
import { addDays, formatDateShort, money, pick, todayStr, weekRange } from '../lib/format'

function Tile({ icon, tone, label, value, hint }) {
  return (
    <div className="bg-white rounded-2xl border border-line shadow-sm p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${tone}`}><i className={`fa-solid ${icon} text-sm`} /></div>
        <p className="text-xs text-muted">{label}</p>
      </div>
      <p className="text-3xl font-bold text-ink">{value}</p>
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  )
}

export default function Reportes() {
  const hoy = todayStr()
  const [ini, fin] = weekRange()
  const dia = useVentas(hoy, hoy)
  const sem = useVentas(ini, fin)
  const top = useApi('/api/reportes/top-tratamientos')

  const pendientes = dia.todas.filter((c) => c.estado === 'pendiente').length
  const canceladas = dia.todas.filter((c) => c.estado === 'cancelada').length
  const colores = ['bg-amber-100 text-amber-600', 'bg-gray-100 text-gray-500', 'bg-orange-50 text-orange-400']

  return (
    <div className="space-y-6">
      <Async loading={dia.loading || sem.loading} error={dia.error || sem.error}
        onRetry={() => { dia.reload(); sem.reload() }}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Tile icon="fa-calendar-check" tone="bg-brand-50 text-brand" label="Citas hoy"
            value={dia.todas.length} hint={`${pendientes} pendientes`} />
          <Tile icon="fa-coins" tone="bg-emerald-50 text-emerald-600" label="Ventas hoy"
            value={money(dia.total)} hint={`${dia.citas.length} tratamientos · ${dia.paquetes.length} paquetes`} />
          <Tile icon="fa-calendar-week" tone="bg-amber-50 text-amber-500" label="Ventas de la semana"
            value={money(sem.total)} hint={`${sem.citas.length} tratamientos · ${sem.paquetes.length} paquetes`} />
          <Tile icon="fa-ban" tone="bg-red-50 text-red-400" label="Canceladas hoy" value={canceladas} />
        </div>
      </Async>

      <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
  <h4 className="font-semibold text-ink mb-3"><i className="fa-solid fa-trophy text-amber-500 mr-2" />Top 3 tratamientos</h4>
  <Async loading={top.loading} error={top.error} onRetry={top.reload}>
    {top.data?.length ? (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {top.data.map((t, i) => (
          <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-line">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${colores[i] ?? colores[2]}`}>{i + 1}</span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate">{pick(t, 'tratamientonombre', 'nombre') ?? '-'}</p>
              <p className="text-xs text-muted">{pick(t, 'solicitudes', 'totalcitas', 'cantidad') ?? 0} citas</p>
            </div>
          </div>
        ))}
      </div>
    ) : <p className="text-sm text-muted py-3 text-center">Sin datos disponibles</p>}
  </Async>
  <p className="text-xs text-muted mt-3">Se actualiza cada noche (2:00 a. m.).</p>
</section>

<HistorialCliente />
    </div>
  )
}

function HistorialCliente() {
  const [cliente, setCliente] = useState(null)
  const [desde, setDesde] = useState(addDays(todayStr(), -90))
  const [hasta, setHasta] = useState(todayStr())
  const [res, setRes] = useState(null)

  async function consultar() {
    if (!cliente) return setRes({ error: 'Selecciona un cliente' })
    if (!desde || !hasta) return setRes({ error: 'Indica las fechas de inicio y fin' })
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
            <ul className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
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
            <div className="max-h-64 overflow-y-auto rounded-xl border border-line">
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