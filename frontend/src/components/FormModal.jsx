import { useState } from 'react'
import Modal from './Modal'

const inputCls = 'w-full px-4 py-2.5 border border-line rounded-xl text-sm focus:outline-none ' +
  'focus:border-brand focus:ring-2 focus:ring-brand/20'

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
    const v = typeof raw === 'string' ? raw.trim() : raw
    if (v === '' || v === null) {
      if (isEdit && !f.required) out[f.name] = null   // permite borrar un opcional
      continue
    }
    out[f.name] = f.type === 'number' || f.type === 'select'
      ? (Number.isNaN(Number(v)) ? v : Number(v))
      : v
  }
  return out
}

export default function FormModal({ title, fields, initial, submitLabel = 'Guardar', onSubmit, onClose }) {
  const [values, setValues] = useState(() => initialValues(fields, initial))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (name, v) => setValues((s) => ({ ...s, [name]: v }))

  async function submit(e) {
    e.preventDefault()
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
      <form onSubmit={submit} className="space-y-3.5">
        {fields.map((f) => {
          const id = `f-${f.name}`
          return (
            <div key={f.name}>
              {f.type !== 'checkbox' && (
                <label htmlFor={id} className="block text-xs font-semibold text-muted mb-1.5">
                  {f.label}{f.required && ' *'}
                </label>
              )}

              {f.type === 'select' ? (
                <select id={id} className={inputCls} required={f.required}
                  value={values[f.name]} onChange={(e) => set(f.name, e.target.value)}>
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
                <textarea id={id} rows={3} className={inputCls} required={f.required}
                  value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />
              ) : (
                <input id={id} className={inputCls} type={f.type ?? 'text'} required={f.required}
                  min={f.min} max={f.max} step={f.step} value={values[f.name]}
                  onChange={(e) => set(f.name, e.target.value)} />
              )}

              {f.hint && <p className="text-xs text-muted mt-1">{f.hint}</p>}
            </div>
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