import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import { inputCls } from '../lib/styles'

export default function Dialog({
  title,
  message,
  options,
  selectLabel,
  required,
  onDelete,
  onClose,
}) {
  const [dest, setDest] = useState('')

  return (
    <ConfirmDialog
      title={title}
      message={message}
      disabled={required && !dest}
      onConfirm={() => onDelete(dest ? Number(dest) : null)}
      onClose={onClose}
    >
      {options.length > 0 && (
        <div className="text-left mb-4">
          <label className="block text-xs font-semibold text-muted mb-1.5">
            {selectLabel}{required && ' *'}
          </label>

          <select
            value={dest}
            onChange={(e) => setDest(e.target.value)}
            className={inputCls}
          >
            <option value="">
              {required ? 'Seleccionar...' : 'No mover nada'}
            </option>

            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {required && options.length === 0 && (
        <p className="text-sm text-red-500 mb-4">
          No hay otro elemento al que mover. Crea uno primero.
        </p>
      )}
    </ConfirmDialog>
  )
}