import { useMemo, useState } from 'react'
import { useApi } from '../../hooks/useApi'
import { Async, EmptyState } from '../../components/ui'
import Modal from '../../components/Modal'
import { lastMonths, todayStr } from '../../lib/format'

const num = (v) => Number(v ?? 0) // pg entrega bigint como string

// Citas: planificado − realizado. Siempre >= 0 (= canceladas + pendientes)
function DiffCitas({ n }) {
  return n === 0
    ? <span className="font-semibold text-emerald-600">0</span>
    : <span className="font-semibold text-amber-600">{n}</span>
}

// Materiales: planificado − utilizado. Negativo = se gastó más de lo previsto
function DiffMat({ n }) {
  if (n === 0) return <span className="font-semibold text-emerald-600">0</span>
  return n < 0
    ? <span className="font-semibold text-red-500" title="Se usó más de lo previsto">{n}</span>
    : <span className="font-semibold text-sky-600" title="Se usó menos de lo previsto">+{n}</span>
}

export default function InformeDiscrepancia() {
  const meses = useMemo(() => lastMonths(12), [])
  const [sel, setSel] = useState(null)

  if (sel) return <Resumen key={`${sel.anio}-${sel.mes}`} sel={sel} onBack={() => setSel(null)} />
  return (
    <>
      <p className="text-sm text-muted mb-4">Selecciona un mes para comparar lo planificado con lo realizado:</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {meses.map((m) => (
          <button key={`${m.anio}-${m.mes}`} onClick={() => setSel(m)}
            className="flex items-center gap-3 bg-white rounded-2xl border border-line shadow-sm p-4 hover:border-brand/40 hover:shadow-md text-left">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <i className="fa-solid fa-calendar text-amber-500" />
            </div>
            <span className="font-medium text-ink text-sm capitalize flex-1">{m.label}</span>
            <i className="fa-solid fa-chevron-right text-muted text-xs" />
          </button>
        ))}
      </div>
    </>
  )
}

function Resumen({ sel, onBack }) {
  const { data, loading, error, reload } = useApi(`/api/reportes/discrepancias/resumen/${sel.anio}/${sel.mes}`)
  const [detalle, setDetalle] = useState(null)
  const [y, m] = todayStr().split('-').map(Number)
  const enCurso = sel.anio === y && sel.mes === m

  const rows = (data ?? []).map((r) => ({
    id: r.idtratamiento, // en el resumen se llama idtratamiento (sin guion bajo)
    nombre: r.nombre_tratamiento,
    planC: num(r.total_citas_planificadas),
    realC: num(r.total_citas_realizadas),
    difC: num(r.discrepancia_citas),
    planM: num(r.total_material_planificado),
    realM: num(r.total_material_utilizado),
    difM: num(r.discrepancia_material),
  }))
  const th = 'py-3 px-3 text-center text-xs uppercase tracking-wider text-muted whitespace-nowrap'

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <button onClick={onBack} className="text-sm text-muted hover:text-brand px-3 py-1.5 rounded-xl hover:bg-brand-50">
          <i className="fa-solid fa-arrow-left mr-1.5" />Volver
        </button>
        <h3 className="text-lg font-semibold text-ink capitalize">{sel.label}</h3>
      </div>

      {enCurso && (
        <p className="mb-4 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          Mes en curso: las citas pendientes aún cuentan como programadas, así que la diferencia puede bajar a medida que se realicen.
        </p>
      )}

      <Async loading={loading} error={error} onRetry={reload}>
        {rows.length === 0 ? (
          <EmptyState icon="fa-file-excel" title="Sin datos para este mes" />
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-line shadow-sm overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b-2 border-line bg-slate-50">
                    <th className={`${th} text-left`}>Tratamiento</th>
                    <th className={th}>Programadas</th><th className={th}>Realizadas</th><th className={th}>No realizadas</th>
                    <th className={th}>Mat. plan.</th><th className={th}>Mat. usado</th><th className={th}>Dif.</th>
                    <th className={th} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-medium text-ink">{r.nombre}</td>
                      <td className="py-3 px-3 text-center">{r.planC}</td>
                      <td className="py-3 px-3 text-center">{r.realC}</td>
                      <td className="py-3 px-3 text-center"><DiffCitas n={r.difC} /></td>
                      <td className="py-3 px-3 text-center">{r.planM}</td>
                      <td className="py-3 px-3 text-center">{r.realM}</td>
                      <td className="py-3 px-3 text-center"><DiffMat n={r.difM} /></td>
                      <td className="py-3 px-3 text-center">
                        <button onClick={() => setDetalle(r)}
                          className="px-3 py-1.5 bg-brand-50 text-brand text-xs font-medium rounded-lg hover:bg-brand-100 whitespace-nowrap">
                          Ver materiales
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-xs text-muted mt-3 space-y-1">
              <p><b>Programadas</b> = todas las citas del mes (cualquier estado). <b>No realizadas</b> = canceladas + pendientes.</p>
              <p><b>Dif. de materiales</b> = planificado − utilizado. Negativo (rojo): se gastó más de lo previsto.</p>
            </div>
          </>
        )}
      </Async>

      {detalle && <DetalleMateriales sel={sel} tratamiento={detalle} onClose={() => setDetalle(null)} />}
    </div>
  )
}

function DetalleMateriales({ sel, tratamiento, onClose }) {
  const { data, loading, error, reload } = useApi(`/api/reportes/discrepancias/${sel.anio}/${sel.mes}`)
  const rows = (data ?? []).filter(
    (r) => Number(r.id_tratamiento) === Number(tratamiento.id) && r.id_material != null)
  const th = 'py-2.5 px-3 text-xs uppercase tracking-wider text-muted'

  return (
    <Modal title={tratamiento.nombre} onClose={onClose} wide>
      <h3 className="text-lg font-semibold text-ink">{tratamiento.nombre}</h3>
      <p className="text-xs text-muted mb-4 capitalize">Detalle por material · {sel.label}</p>
      <Async loading={loading} error={error} onRetry={reload}>
        {rows.length === 0 ? (
          <p className="text-sm text-muted py-4 text-center">Este tratamiento no tiene materiales configurados ni consumo en el mes.</p>
        ) : (
          <div className="rounded-xl border border-line overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-line">
                  <th className={`${th} text-left`}>Material</th>
                  <th className={`${th} text-center`}>Planificado</th>
                  <th className={`${th} text-center`}>Utilizado</th>
                  <th className={`${th} text-center`}>Dif.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id_material}>
                    <td className="py-2.5 px-3 font-medium text-ink">{r.nombre_material}</td>
                    <td className="py-2.5 px-3 text-center">{num(r.cantidad_planificada_material)}</td>
                    <td className="py-2.5 px-3 text-center">{num(r.cantidad_utilizada_material)}</td>
                    <td className="py-2.5 px-3 text-center"><DiffMat n={num(r.discrepancia_material)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Async>
      <button onClick={onClose}
        className="mt-5 w-full px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">
        Cerrar
      </button>
    </Modal>
  )
}