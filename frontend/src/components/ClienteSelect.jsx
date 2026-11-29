import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { inputCls } from '../lib/styles'
import FormModal from './FormModal'
import { clienteFields } from '../config/clienteFields'
import { useToast } from './Toast'

export default function ClienteSelect({ value, onChange, allowCreate = false, disabled = false }) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [found, setFound] = useState([])
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const term = q.trim()

  useEffect(() => {
    if (term.length < 2) return
    let cancelled = false
    const t = setTimeout(() => {
      api.get(`/api/clientes?q=${encodeURIComponent(term)}`)
        .then((r) => { if (!cancelled) setFound(r.data) })
        .catch(() => { if (!cancelled) setFound([]) })
    }, 300)
    return () => { cancelled = true; clearTimeout(t) }
  }, [term])

  const results = term.length < 2 ? [] : found
  const choose = (c) => { onChange(c); setQ(''); setOpen(false) }

  return (
    <>
      {value ? (
        <div className="flex items-center justify-between px-4 py-2.5 border border-line rounded-xl text-sm bg-brand-50">
          <span className="font-medium text-ink">{value.nombre}</span>
          {!disabled && (
            <button type="button" onClick={() => onChange(null)} className="text-xs text-brand font-medium">Cambiar</button>
          )}
        </div>
      ) : (
        <div className="relative">
          <input className={inputCls} value={q} placeholder="Buscar por nombre o CI..." autoComplete="off"
            onChange={(e) => { setQ(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)} />
          {open && term.length >= 2 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-line rounded-xl shadow-lg max-h-52 overflow-y-auto">
              {results.map((c) => (
                <div key={c.idcliente} onMouseDown={(e) => { e.preventDefault(); choose(c) }}
                  className="px-4 py-2 text-sm hover:bg-brand-50 cursor-pointer flex justify-between">
                  <span className="text-ink">{c.nombre}</span>
                  <span className="text-xs text-muted">{c.ci}</span>
                </div>
              ))}
              {results.length === 0 && <p className="px-4 py-2 text-sm text-muted">Sin resultados</p>}
              {allowCreate && (
                <div onMouseDown={(e) => { e.preventDefault(); setOpen(false); setCreating(true) }}
                  className="px-4 py-2 text-sm text-brand font-medium border-t border-line hover:bg-brand-50 cursor-pointer">
                  <i className="fa-solid fa-plus mr-1.5" />Nuevo cliente
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {creating && (
        <FormModal title="Nuevo cliente" fields={clienteFields} submitLabel="Crear"
          onSubmit={async (payload) => {
            const r = await api.post('/api/clientes', payload)
            toast('Cliente creado')
            onChange(r.data)
          }}
          onClose={() => setCreating(false)} />
      )}
    </>
  )
}