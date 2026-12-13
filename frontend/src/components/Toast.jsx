import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const toast = useCallback((message, ok = true) => {
    const id = ++counter.current
    setToasts((t) => [...t, { id, message, ok }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} role="status"
            className={`flex items-center gap-2.5 px-5 py-3 rounded-xl shadow-lg border bg-white text-sm font-medium
              ${t.ok ? 'text-ink border-emerald-200' : 'text-red-600 border-red-200'}`}>
            <i className={`fa-solid ${t.ok ? 'fa-circle-check text-emerald-500' : 'fa-circle-exclamation text-red-500'}`} />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast debe usarse dentro de <ToastProvider>')
  return ctx
}