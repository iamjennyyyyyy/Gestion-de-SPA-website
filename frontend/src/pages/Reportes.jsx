import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { useVentas } from '../hooks/useVentas'
import { api } from '../lib/api'
import { Async } from '../components/ui'
import ClienteSelect from '../components/ClienteSelect'
import { formatDateShort, money, pick, todayStr, weekRange } from '../lib/format'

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
          <h4 className="font-semibold text-ink mb-3"><i className="fa-solid fa-trophy text-amber-500 mr-2" />Top 3 tratamientos</h4>
          <Async loading={top.loading} error={top.error} onRetry={top.reload}>
            {top.data?.length ? (
              <ul className="space-y-2">
                {top.data.map((t, i) => (
                  <li key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-line">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${colores[i] ?? colores[2]}`}>{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{pick(t, 'tratamientonombre', 'nombre') ?? '-'}</p>
                      <p className="text-xs text-muted">{pick(t, 'solicitudes', 'totalcitas', 'cantidad') ?? 0} citas</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted py-3 text-center">Sin datos disponibles</p>}
          </Async>
          <p className="text-xs text-muted mt-3">Se actualiza cada noche (2:00 a. m.).</p>
        </section>

        <HistorialCliente />
      </div>
    </div>
  )
}

function HistorialCliente() {
  const [cliente, setCliente] = useState(null)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [res, setRes] = useState(null)

  async function cargar(tipo) {
    if (!cliente) return setRes({ error: 'Selecciona un cliente primero' })
    let url = `/api/reportes/empleados-por-cliente/${cliente.idcliente}`
    if (tipo === 'servicios') {
      if (!desde || !hasta) return setRes({ error: 'Indica las fechas de inicio y fin' })
      url = `/api/reportes/servicios-cliente/${cliente.idcliente}?fechaInicio=${desde}&fechaFin=${hasta}`
    }
    setRes({ loading: true })
    try {
      const r = await api.get(url)
      setRes({ tipo, rows: r.data })
    } catch (e) {
      setRes({ error: e.message })
    }
  }

  return (
    <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
      <h4 className="font-semibold text-ink mb-3"><i className="fa-solid fa-user-clock text-brand mr-2" />Historial de cliente</h4>
      <div className="space-y-2">
        <ClienteSelect value={cliente} onChange={(c) => { setCliente(c); setRes(null) }} />
        <div className="flex gap-2">
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde"
            className="flex-1 px-3 py-2 border border-line rounded-xl text-sm" />
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta"
            className="flex-1 px-3 py-2 border border-line rounded-xl text-sm" />
        </div>
        <div className="flex gap-2">
          <button onClick={() => cargar('empleados')} className="flex-1 px-3 py-2 bg-brand-50 text-brand text-xs font-medium rounded-xl hover:bg-brand-100">
            Ver empleados
          </button>
          <button onClick={() => cargar('servicios')} className="flex-1 px-3 py-2 bg-brand-50 text-brand text-xs font-medium rounded-xl hover:bg-brand-100">
            Ver servicios por fechas
          </button>
        </div>
      </div>

      <div className="mt-3">
        {!res && <p className="text-xs text-muted text-center py-2">Selecciona un cliente</p>}
        {res?.loading && <p className="text-xs text-muted text-center py-2">Cargando...</p>}
        {res?.error && <p role="alert" className="text-xs text-red-500 text-center py-2">{res.error}</p>}
        {res?.rows && (res.rows.length === 0
  ? <p className="text-xs text-muted text-center py-2">Sin resultados</p>
  : (
    <ul className="space-y-1.5">
      {res.rows.map((r, i) => res.tipo === 'empleados' ? (
        <li key={i} className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg border border-line text-xs">
          <i className="fa-solid fa-user-tie text-brand" />
          <span className="font-medium text-ink">{r.nombre}</span>
        </li>
      ) : (
        <li key={i} className="flex justify-between px-3 py-2 bg-slate-50 rounded-lg border border-line text-xs">
          <span>
            <b className="text-ink">{r.nombre_servicio}</b>
            <span className="block text-muted">{formatDateShort(r.fecha_servicio)}</span>
          </span>
          <span className="text-brand font-semibold">
            {r.tipo_servicio === 'PAQUETE' ? 'Paquete' : 'Tratamiento'}
          </span>
        </li>
      ))}
    </ul>
  ))}
      </div>
    </section>
  )
}