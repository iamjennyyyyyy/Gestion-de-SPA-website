import { useState } from 'react'
import Modal from './Modal'
import Field from './Field'
import { inputCls, inputErrCls } from '../lib/styles'
import { minLen } from '../lib/validators'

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
    const n = Number(s)
    if (Number.isNaN(n)) return 'Número no válido'
    if (f.min != null && n < f.min) return `Debe ser al menos ${f.min}`
    if (f.max != null && n > f.max) return `Debe ser como máximo ${f.max}`
  }
  const rule = f.validate ?? (f.name === 'nombre' ? minLen(4) : null)
  return rule ? rule(raw, values) : ''
}

export default function FormModal({ title, fields, initial, submitLabel = 'Guardar', onSubmit, onClose }) {
  const [values, setValues] = useState(() => initialValues(fields, initial))
  const [touched, setTouched] = useState({})
  const [tried, setTried] = useState(false)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (name, v) => setValues((s) => ({ ...s, [name]: v }))
  const blur = (name) => () => setTouched((t) => ({ ...t, [name]: true }))
  const errors = Object.fromEntries(fields.map((f) => [f.name, fieldError(f, values)]))
  const show = (name) =>
  (touched[name] || tried || String(values[name] ?? '').trim() !== '') ? errors[name] : ''

  async function submit(e) {
    e.preventDefault()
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
                  <input id={id} type="checkbox" checked={values[f.name]} maxLength={f.maxLength} inputMode={f.inputMode}
                    onChange={(e) => set(f.name, e.target.checked)} className="w-4 h-4 accent-brand" />
                  {f.label}
                </label>
              ) : f.type === 'textarea' ? (
                <textarea id={id} rows={3} className={cls} value={values[f.name]} onBlur={blur(f.name)}
                  onChange={(e) => set(f.name, e.target.value)} />
              ) : (
                <input id={id} className={cls} type={f.type ?? 'text'} min={f.min} max={f.max} step={f.step}
                  autoComplete={f.type === 'password' ? 'new-password' : undefined}
                  value={values[f.name]} onBlur={blur(f.name)} onChange={(e) => set(f.name, e.target.value)} />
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