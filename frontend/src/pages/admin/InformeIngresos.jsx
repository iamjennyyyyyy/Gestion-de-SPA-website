import { useCallback, useMemo, useState, useEffect } from 'react'
import { api } from '../../lib/api'
import { Async } from '../../components/ui'
import { lastMonths, money } from '../../lib/format'
import { onServerChange } from '../../lib/realtime'

const num = (v) => Number(v ?? 0)

export default function InformeIngresos() {
  const meses = useMemo(() => lastMonths(12), [])
  const [state, setState] = useState({ rows: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: true }))
    setTick((t) => t + 1)
  }, [])

  useEffect(() => onServerChange(() => setTick((t) => t + 1)), [])
  
  useEffect(() => {
    let cancelled = false
    Promise.all(
      meses.map((m) => {
        const fecha = `${m.anio}-${String(m.mes).padStart(2, '0')}-01`
        return api.get(`/api/reportes/ingresos?fecha=${fecha}`).then((r) => ({ ...m, ...r.data }))
      }),
    )
      .then((rows) => { if (!cancelled) setState({ rows, error: null, loading: false }) })
      .catch((e) => { if (!cancelled) setState({ rows: null, error: e.message, loading: false }) })
    return () => { cancelled = true }
  }, [meses, tick])

  const rows = state.rows ?? []
  const totalGeneral = rows.reduce((s, r) => s + num(r.ingresos_totales), 0)
  const th = 'py-3 px-4 text-xs uppercase tracking-wider text-muted'

  return (
    <Async loading={state.loading} error={state.error} onRetry={reload}>
      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <p className="text-xs text-muted max-w-md">
          Los tratamientos cuentan en el mes en que se realizaron; los paquetes, en el mes de compra. Últimos 12 meses.
        </p>
        <span className="px-3 py-1.5 bg-brand-50 text-brand-700 text-sm font-semibold rounded-full">
          Total (12 meses): {money(totalGeneral)}
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-line shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-line">
              <th className={`${th} text-left`}>Mes</th>
              <th className={`${th} text-right`}>Tratamientos</th>
              <th className={`${th} text-right`}>Ingresos</th>
              <th className={`${th} text-right`}>Paquetes</th>
              <th className={`${th} text-right`}>Ingresos</th>
              <th className={`${th} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={`${r.anio}-${r.mes}`} className="hover:bg-slate-50">
                <td className="py-3 px-4 font-medium text-ink capitalize">{r.label}</td>
                <td className="py-3 px-4 text-right">{num(r.cantidad_tratamientos_individuales)}</td>
                <td className="py-3 px-4 text-right">{money(r.ingresos_tratamientos)}</td>
                <td className="py-3 px-4 text-right">{num(r.cantidad_paquetes_v)}</td>
                <td className="py-3 px-4 text-right">{money(r.ingresos_paquete)}</td>
                <td className="py-3 px-4 text-right font-bold text-brand">{money(r.ingresos_totales)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Async>
  )
}