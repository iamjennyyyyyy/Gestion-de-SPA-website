const ok = ''
const LETRAS = /^[\p{L}\s.'-]+$/u

export const minLen = (n) => (s) => (String(s).trim().length < n ? `Mínimo ${n} caracteres` : ok)

export const soloLetras = (s) => (LETRAS.test(String(s).trim()) ? ok : 'Solo se permiten letras')
export const conLetras = (s) => (/\p{L}/u.test(String(s)) ? ok : 'Debe contener letras, no solo números')

// Devuelve el primer error de la lista de reglas
export const compose = (...rules) => (v, all) => {
  for (const r of rules) {
    const e = r(v, all)
    if (e) return e
  }
  return ok
}

export const nombreLetras = (min = 4) => compose(soloLetras, minLen(min))

export const nombreCompleto = (s) => {
  const t = String(s).trim()
  if (!LETRAS.test(t)) return 'Solo se permiten letras'
  if (t.length < 4) return 'Mínimo 4 caracteres'
  return t.includes(' ') ? ok : 'Escribe nombre y apellido'
}

export const telefono = (min = 7, max = 15) => (s) => {
  const d = String(s).replace(/[\s\-()]/g, '')
  if (!/^\d+$/.test(d)) return 'Solo números'
  return d.length < min || d.length > max ? `Debe tener entre ${min} y ${max} dígitos` : ok
}

export const email = (s) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim()) ? ok : 'Email no válido')

export const multiple = (n) => (s) => (Number(s) % n === 0 ? ok : `Debe ser múltiplo de ${n}`)

export const password = (s) =>
  String(s).length < 8 ? 'Mínimo 8 caracteres' : String(s).length > 72 ? 'Máximo 72 caracteres' : ok

export const username = (s) =>
  /^[A-Za-z0-9._-]{3,50}$/.test(String(s).trim()) ? ok : '3 a 50 caracteres: letras, números, . _ -'

export function ci(s) {
  const d = String(s).replace(/[\s.-]/g, '')
  if (!/^\d+$/.test(d)) return 'Solo números'
  if (d.length !== 11) return `Debe tener 11 dígitos (tiene ${d.length})`
  const siglo = Number(d[6])
  let y = Number(d.slice(0, 2))
  if (siglo <= 5) y += 1900
  else if (siglo <= 8) y += 2000
  else return 'Dígito de siglo no válido'
  const now = new Date().getFullYear()
  if (y < now - 120 || y > now - 1) return 'Año de nacimiento no válido'
  const m = Number(d.slice(2, 4))
  const day = Number(d.slice(4, 6))
  if (m < 1 || m > 12) return 'Mes no válido'
  if (day < 1 || day > new Date(y, m, 0).getDate()) return 'Día no válido'
  return ok
}