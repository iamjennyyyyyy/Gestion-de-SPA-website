import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import { api } from '../lib/api'

export default function MigrateDeleteDialog({ title, message, options, selectLabel, required, onDelete, onClose }) {
  const [dest, setDest] = useState('')
  return (
    <ConfirmDialog title={title} message={message} disabled={required && !dest}
      onConfirm={() => onDelete(dest ? Number(dest) : null)} onClose={onClose}>
      {options.length > 0 && (
        <div className="text-left mb-4">
          <label className="block text-xs font-semibold text-muted mb-1.5">
            {selectLabel}{required && ' *'}
          </label>
          <select value={dest} onChange={(e) => setDest(e.target.value)}
            className="w-full px-4 py-2.5 border border-line rounded-xl text-sm">
            <option value="">{required ? 'Seleccionar...' : 'No mover nada'}</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      )}
    </ConfirmDialog>
  )
}

// Fabrica el `renderDelete` que espera CrudPage.
// eslint-disable-next-line react-refresh/only-export-components
export function migrateDelete({ endpoint, idField, nameOf, entity, done, message, selectLabel, required = () => false }) {
  return function renderDelete(row, { data, close, reload, toast }) {
    const options = data
      .filter((r) => r[idField] !== row[idField])
      .map((r) => ({ value: r[idField], label: nameOf(r) }))
    return (
      <MigrateDeleteDialog
        title={`Eliminar ${entity}`} message={message(row)} options={options}
        selectLabel={selectLabel} required={required(row)} onClose={close}
        onDelete={async (dest) => {
          await api.del(`${endpoint}/${row[idField]}${dest ? `?migrarA=${dest}` : ''}`)
          toast(done)
          reload()
        }}
      />
    )
  }
}