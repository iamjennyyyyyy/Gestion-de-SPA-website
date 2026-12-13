import { useState } from 'react'
import { useVentas } from '../../hooks/useVentas'
import { Async, EmptyState } from '../../components/ui'
import { formatDateShort, money, monthStart, todayStr } from '../../lib/format'

export default function Ventas() {
  const [desde, setDesde] = useState(monthStart())
  const [hasta, setHasta] = useState(todayStr())
  const [tab, setTab] = useState('citas')
  const v = useVentas(desde, hasta)

  const th = 'py-3 px-4 text-left text-xs uppercase tracking-wider text-muted'
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Periodo</span>
        <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} aria-label="Desde"
          className="px-2.5 py-1.5 border border-line rounded-lg text-xs bg-white" />
        <span className="text-xs text-muted">a</span>
        <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} aria-label="Hasta"
          className="px-2.5 py-1.5 border border-line rounded-lg text-xs bg-white" />
      </div>

      <Async loading={v.loading} error={v.error} onRetry={v.reload}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-brand-50 rounded-2xl p-5">
            <p className="text-xs text-brand-700 font-medium">Tratamientos individuales</p>
            <p className="text-2xl font-bold text-ink mt-1">{money(v.totalCitas)}</p>
            <p className="text-xs text-muted mt-1">{v.citas.length} citas realizadas</p>
          </div>
          <div className="bg-amber-50 rounded-2xl p-5">
            <p className="text-xs text-amber-700 font-medium">Paquetes vendidos</p>
            <p className="text-2xl font-bold text-ink mt-1">{money(v.totalPaquetes)}</p>
            <p className="text-xs text-muted mt-1">{v.paquetes.length} paquetes</p>
          </div>
          <div className="bg-ink rounded-2xl p-5">
            <p className="text-xs text-white/70 font-medium">Total</p>
            <p className="text-2xl font-bold text-white mt-1">{money(v.total)}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
          <div className="flex gap-1 p-2 border-b border-line">
            {[['citas', 'Tratamientos individuales'], ['paquetes', 'Paquetes vendidos']].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`px-4 py-2 text-sm font-medium rounded-lg ${tab === k ? 'bg-brand text-white shadow-sm' : 'text-muted hover:bg-slate-50'}`}>
                {l}
              </button>
            ))}
          </div>

          {(tab === 'citas' ? v.citas : v.paquetes).length === 0 ? (
            <EmptyState icon="fa-receipt" title="Sin ventas en este periodo" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-line">
                    {tab === 'citas'
                      ? ['Fecha', 'Cliente', 'Tratamiento', 'Empleado', 'Precio'].map((h) => <th key={h} className={th}>{h}</th>)
                      : ['Compra', 'Cliente', 'Paquete', 'Precio'].map((h) => <th key={h} className={th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tab === 'citas'
                    ? v.citas.map((c) => (
                      <tr key={c.idcita} className="hover:bg-slate-50">
                        <td className="py-3 px-4">{formatDateShort(c.fecha)}</td>
                        <td className="py-3 px-4">{c.clientenombre ?? '-'}</td>
                        <td className="py-3 px-4">{c.tratamientonombre ?? '-'}</td>
                        <td className="py-3 px-4">{c.empleadonombre ?? '-'}</td>
                        <td className="py-3 px-4 font-medium">{money(c.precio)}</td>
                      </tr>
                    ))
                    : v.paquetes.map((p) => (
                      <tr key={p.idpaquetevendido} className="hover:bg-slate-50">
                        <td className="py-3 px-4">{formatDateShort(p.fechacompra)}</td>
                        <td className="py-3 px-4">{p.clientenombre ?? '-'}</td>
                        <td className="py-3 px-4">{p.paquetenombre ?? '-'}</td>
                        <td className="py-3 px-4 font-medium">{money(p.precio)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Async>
    </div>
  )
}