import { useState } from 'react'
import Modal from './Modal'

export default function ConfirmDialog({
  title, message, confirmLabel = 'Eliminar', cancelLabel = 'Cancelar', disabled = false, children, onConfirm, onClose,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [failed, setFailed] = useState(false) // el servidor rechazó la acción: reintentar no sirve

  async function run() {
    setBusy(true)
    setError('')
    setFailed(false)
    try {
      await onConfirm()
      onClose()
    } catch (e) {
      setError(e.message)
      setBusy(false)
      // Solo se permite reintentar si no hubo conexión (status 0)
      setFailed(e.status !== 0)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
          <i className="fa-solid fa-triangle-exclamation text-red-500 text-xl" />
        </div>
        <h3 className="text-lg font-semibold text-ink mb-2">{title}</h3>
        <p className="text-sm text-muted mb-5">{message}</p>
        {!failed && children}
        {error && (
          <p role="alert" className="text-sm text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-4">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <button onClick={onClose} disabled={busy}
            className="flex-1 px-4 py-2.5 bg-gray-100 text-muted rounded-xl text-sm font-medium hover:bg-gray-200">
            {cancelLabel}
          </button>
          {!failed && (
            <button onClick={run} disabled={busy || disabled}
              className="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-xl text-sm font-medium">
              {busy ? 'Procesando...' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}