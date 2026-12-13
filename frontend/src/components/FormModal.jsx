import { useEffect, useRef, useState } from 'react'
import Modal from './Modal'
import Field from './Field'
import { inputCls, inputErrCls } from '../lib/styles'
import { minLen } from '../lib/validators'

// Tiempo sin teclear antes de mostrar el error de un campo
const TYPING_DELAY = 1500

// Lo que no encaje no se escribe, pero se avisa con un error.
const CHARSETS = {
  letters: { bad: /[^\p{L}\s.'-]/gu, msg: 'Solo se permiten letras' },
  digits: { bad: /\D/g, msg: 'Solo se permiten números' },
  phone: { bad: /[^\d\s()-]/g, msg: 'Solo se permiten números' },
}

// step con decimales ('0.01') => número decimal; sin step => entero
const isDecimal = (f) => f.type === 'number' && String(f.step ?? '').includes('.')

function sanitize(f, raw) {
  const text = String(raw)
  let v = text
  let rule = null
  if (f.type === 'number') {
    const dec = isDecimal(f)
    if (dec) v = v.replace(/,/g, '.') // coma decimal -> punto (no es un error)
    rule = { bad: dec ? /[^\d.]/g : /\D/g, msg: 'Solo se permiten números' }
  } else if (f.charset) {
    rule = CHARSETS[f.charset]
  }
  if (!rule) return { value: text, flash: '' }

  let out = v.replace(rule.bad, '')
  if (isDecimal(f)) {
    const i = out.indexOf('.')
    if (i !== -1) out = out.slice(0, i + 1) + out.slice(i + 1).replace(/\./g, '')
  }
  return { value: out, flash: out !== v ? rule.msg : '' }
}

function initialValues(fields, initial) {
  return Object.fromEntries(
    fields.map((f) => [f.name, initial?.[f.name] ?? (f.type === 'checkbox' ? false : '')]),
  )
}

function toPayload(fields, values, isEdit) {
  const out = {}
  for (const f of fields) {
    const raw = values[f.name]
    if (f.type === 'checkbox') { out[f.name] = Boolean(raw); continue }
    const v = typeof raw === 'string' && f.type !== 'password' ? raw.trim() : raw
    if (v === '' || v === null) {
      if (isEdit && !f.required) out[f.name] = null
      continue
    }
    out[f.name] = f.type === 'number' || f.type === 'select'
      ? (Number.isNaN(Number(v)) ? v : Number(v))
      : v
  }
  return out
}

function fieldError(f, values) {
  if (f.type === 'checkbox') return ''
  const raw = values[f.name]
  const s = String(raw ?? '').trim()
  if (s === '') return f.required ? 'Este campo es obligatorio' : ''
  if (f.type === 'number') {
    const dec = isDecimal(f)
    if (!(dec ? /^\d+(\.\d{1,2})?$/ : /^\d+$/).test(s))
      return dec ? 'Escribe un número válido (máx. 2 decimales)' : 'Debe ser un número entero'
    const n = Number(s)
    if (f.min != null && n < f.min) return `Debe ser al menos ${f.min}`
    if (f.max != null && n > f.max) return `Debe ser como máximo ${f.max}`
  }
  const rule = f.validate ?? (f.name === 'nombre' ? minLen(4) : null)
  return rule ? rule(raw, values) : ''
}

export default function FormModal({ title, fields, initial, submitLabel = 'Guardar', onSubmit, onClose }) {
  const [values, setValues] = useState(() => initialValues(fields, initial))
  const [touched, setTouched] = useState({})
  const [flash, setFlash] = useState({}) // aviso momentáneo de carácter no permitido
  const [typing, setTyping] = useState({}) // campos que se están escribiendo ahora mismo
  const [tried, setTried] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const timers = useRef({})

  useEffect(() => {
    const t = timers.current
    return () => Object.values(t).forEach(clearTimeout)
  }, [])

  const stopTyping = (name) => {
    clearTimeout(timers.current[name])
    setTyping((m) => (m[name] ? { ...m, [name]: false } : m))
  }
  const startTyping = (name) => {
    clearTimeout(timers.current[name])
    setTyping((m) => (m[name] ? m : { ...m, [name]: true }))
    timers.current[name] = setTimeout(() => stopTyping(name), TYPING_DELAY)
  }

  const set = (name, v) => setValues((s) => ({ ...s, [name]: v }))
  const change = (f) => (e) => {
    const { value, flash: msg } = sanitize(f, e.target.value)
    set(f.name, value)
    setFlash((m) => ({ ...m, [f.name]: msg }))
    startTyping(f.name)
  }
  const blur = (name) => () => {
    setTouched((t) => ({ ...t, [name]: true }))
    setFlash((m) => ({ ...m, [name]: '' }))
    stopTyping(name)
  }
  const errors = Object.fromEntries(fields.map((f) => [f.name, fieldError(f, values)]))
  const show = (name) => {
    if (flash[name]) return flash[name]
    if (typing[name]) return '' // esperar a que termine de escribir
    return touched[name] || tried || String(values[name] ?? '').trim() !== '' ? errors[name] : ''
  }

  async function submit(e) {
    e.preventDefault()
    Object.values(timers.current).forEach(clearTimeout)
    setTyping({})
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    setError('')
    setSaving(true)
    try {
      await onSubmit(toPayload(fields, values, Boolean(initial)))
      onClose()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <h3 className="text-lg font-semibold text-ink mb-5">{title}</h3>
      <form onSubmit={submit} noValidate className="space-y-3.5">
        {fields.map((f) => {
          const id = `f-${f.name}`
          const err = show(f.name)
          const cls = err ? inputErrCls : inputCls
          return (
            <Field key={f.name} htmlFor={id} required={f.required} error={err} hint={f.hint}
              label={f.type === 'checkbox' ? null : f.label}>
              {f.type === 'select' ? (
                <select id={id} className={cls} value={values[f.name]} onBlur={blur(f.name)}
                  onChange={(e) => set(f.name, e.target.value)}>
                  <option value="">Seleccionar...</option>
                  {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === 'checkbox' ? (
                <label className="flex items-center gap-2 cursor-pointer text-sm text-ink">
                  <input id={id} type="checkbox" checked={values[f.name]}
                    onChange={(e) => set(f.name, e.target.checked)} className="w-4 h-4 accent-brand" />
                  {f.label}
                </label>
              ) : f.type === 'textarea' ? (
                <textarea id={id} rows={3} className={cls} value={values[f.name]} onBlur={blur(f.name)}
                  maxLength={f.maxLength}
                  onChange={(e) => { set(f.name, e.target.value); startTyping(f.name) }} />
              ) : (
                <input id={id} className={cls}
                  type={f.type === 'number' ? 'text' : (f.type ?? 'text')}
                  inputMode={f.inputMode ?? (f.type === 'number' ? (isDecimal(f) ? 'decimal' : 'numeric') : undefined)}
                  maxLength={f.maxLength}
                  autoComplete={f.type === 'password' ? 'new-password' : undefined}
                  value={values[f.name]} onBlur={blur(f.name)} onChange={change(f)} />
              )}
            </Field>
          )
        })}

        {error && (
          <p role="alert" className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">
            Cancelar
          </button>
          <button type="submit" disabled={saving}
            className="flex-1 px-4 py-2.5 bg-brand hover:bg-brand-600 disabled:opacity-60 text-white rounded-xl text-sm font-medium">
            {saving ? 'Guardando...' : submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  )
}