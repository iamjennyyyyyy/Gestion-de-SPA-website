import { useApi } from './useApi'

const sum = (rows) => rows.reduce((s, r) => s + Number(r.precio || 0), 0)

// Ventas = tratamientos individuales realizados + paquetes comprados en el rango
export function useVentas(desde, hasta) {
  const c = useApi(`/api/citas/intervalo/fechas?fecha1=${desde}&fecha2=${hasta}`)
  const p = useApi(`/api/paquetes-vendidos/filtros/intervalo-compra?fecha1=${desde}&fecha2=${hasta}`)
  const todas = c.data ?? []
  const citas = todas.filter((x) => x.estado === 'realizada' && !x.idpaquetevendido)
  const paquetes = p.data ?? []
  const totalCitas = sum(citas)
  const totalPaquetes = sum(paquetes)
  return {
    todas, citas, paquetes, totalCitas, totalPaquetes, total: totalCitas + totalPaquetes,
    loading: c.loading || p.loading,
    error: c.error || p.error,
    reload: () => { c.reload(); p.reload() },
  }
}