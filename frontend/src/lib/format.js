export const money = (n) => '$' + Number(n || 0).toFixed(2)

// Fecha LOCAL YYYY-MM-DD (no uses toISOString: es UTC)
export const todayStr = () => new Date().toLocaleDateString('en-CA')

export const formatTime = (t) => (t ? t.slice(0, 5) : '-')
export const formatDateShort = (d) => (d ? d.slice(0, 10).split('-').reverse().join('/') : '-')

export const longDate = () =>
  new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })

export function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}

export const monthStart = () => todayStr().slice(0, 8) + '01'

// Semana lunes-domingo (el spa cierra los domingos)
export function weekRange() {
  const d = new Date()
  const start = new Date(d)
  start.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return [start.toLocaleDateString('en-CA'), end.toLocaleDateString('en-CA')]
}

export function lastMonths(n = 12) {
  const out = []
  const d = new Date()
  d.setDate(1) // evita desbordes de mes
  for (let i = 0; i < n; i++) {
    out.push({
      anio: d.getFullYear(),
      mes: d.getMonth() + 1,
      label: d.toLocaleDateString('es', { month: 'long', year: 'numeric' }),
    })
    d.setMonth(d.getMonth() - 1)
  }
  return out
}

export const mesLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('es', { month: 'long', year: 'numeric' })
}

// Primer campo que exista en la fila (para columnas cuyo nombre no controlamos)
export const pick = (row, ...keys) => {
  for (const k of keys) if (row[k] != null) return row[k]
  return undefined
}

// 09:00, 09:30 ... 18:00 (los mismos que acepta el modelo Cita)
export const HORAS = Array.from({ length: 19 }, (_, i) => {
  const m = 9 * 60 + i * 30
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 === 0 ? '00' : '30'}`
})

const aMin = (h) => { const [a, b] = h.split(':').map(Number); return a * 60 + b }
// Horas de inicio en las que una cita de `duracion` minutos termina antes de las 18:00
export const horasPara = (duracion = 0) => HORAS.filter((h) => aMin(h) + Number(duracion) <= 18 * 60)