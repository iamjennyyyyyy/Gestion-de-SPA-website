import { useState } from 'react'
import { useAuth } from '../auth/AuthContext'
import { useApi } from '../hooks/useApi'
import { Async, EmptyState, EstadoBadge, CountBadge } from '../components/ui'
import { money, todayStr, formatTime, longDate } from '../lib/format'

export default function Inicio() {
  const { user } = useAuth()
  const [hoy] = useState(todayStr)
  const { data, loading, error, reload } = useApi(`/api/citas/fecha?fecha=${hoy}`)

  const citas = [...(data ?? [])].sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''))
  const pendientes = citas.filter((c) => c.estado === 'pendiente').length
  const realizadas = citas.filter((c) => c.estado === 'realizada')
  const paq = useApi(`/api/paquetes-vendidos/filtros/intervalo-compra?fecha1=${hoy}&fecha2=${hoy}`)
  const ventasPaq = (paq.data ?? []).reduce((s, p) => s + Number(p.precio || 0), 0)
  const ventas = realizadas.reduce((s, c) => s + Number(c.precio || 0), 0) + ventasPaq

  const stats = [
    { label: 'Citas hoy', value: citas.length, icon: 'fa-calendar-day', tone: 'bg-brand-50 text-brand' },
    { label: 'Pendientes', value: pendientes, icon: 'fa-hourglass-half', tone: 'bg-amber-50 text-amber-500' },
    { label: 'Ventas hoy', value: money(ventas), icon: 'fa-coins', tone: 'bg-emerald-50 text-emerald-600', hint: `${realizadas.length} realizadas · ${paq.data?.length ?? 0} paquetes`},
  ]

  return (
    <div className="space-y-6">
      <div className="bg-linear-to-br from-brand to-brand-700 rounded-2xl p-6 md:p-8 text-white shadow-md">
        <h2 className="font-semibold text-lg"><i className="fa-solid fa-spa mr-2" />Bienvenido/a, {user.username}</h2>
        <p className="text-white/80 text-sm mt-1">Hoy es {longDate()}</p>
      </div>

      <Async loading={loading} error={error} onRetry={reload}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-line shadow-sm flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.tone}`}>
                <i className={`fa-solid ${s.icon}`} />
              </div>
              <div>
                <p className="text-xs text-muted">{s.label}</p>
                <p className="text-2xl font-bold text-ink">{s.value}</p>
                {s.hint && <p className="text-xs text-muted">{s.hint}</p>}
              </div>
            </div>
          ))}
        </div>

        <section className="bg-white rounded-2xl border border-line shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h3 className="font-semibold text-ink"><i className="fa-solid fa-clock text-brand mr-2" />Citas de hoy</h3>
            <CountBadge>{citas.length}</CountBadge>
          </div>

          {citas.length === 0 ? (
            <EmptyState icon="fa-calendar-check" title="¡Sin citas hoy!" hint="Un día libre para ti y tu equipo." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-line text-left text-xs uppercase tracking-wider text-muted">
                    <th className="py-3 px-4">Hora</th>
                    <th className="py-3 px-4">Cliente</th>
                    <th className="py-3 px-4">Tratamiento</th>
                    <th className="py-3 px-4">Empleado</th>
                    <th className="py-3 px-4">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {citas.map((c) => (
                    <tr key={c.idcita} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-ink">{formatTime(c.hora)}</td>
                      <td className="py-3 px-4">{c.clientenombre ?? '-'}</td>
                      <td className="py-3 px-4">{c.tratamientonombre ?? '-'}</td>
                      <td className="py-3 px-4">{c.empleadonombre ?? '-'}</td>
                      <td className="py-3 px-4"><EstadoBadge estado={c.estado} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </Async>
    </div>
  )
}