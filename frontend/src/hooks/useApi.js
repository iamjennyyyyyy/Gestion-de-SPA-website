import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { onServerChange } from '../lib/realtime'

// Si la url cambia con el componente montado, ponle `key={url}` al componente
// que lo usa para que el estado se reinicie.
export function useApi(url) {
  const [state, setState] = useState({ data: null, meta: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  const latest = useRef(0) // solo vale la respuesta de la última petición

  useEffect(() => {
    let cancelled = false
    api.get(url)
      .then((r) => { if (!cancelled) setState({ data: r.data, meta: r.pagination ?? null, error: null, loading: false }) })
      .catch((e) => { if (!cancelled) setState({ data: null, meta: null, error: e.message, loading: false }) })
    return () => { cancelled = true }
  }, [url, tick])

  // Cambios hechos por cualquier usuario: refresco silencioso (sin spinner, sin borrar lo que ya se ve)
  useEffect(() => onServerChange(() => {
    const id = ++latest.current
    api.get(url)
            .then((r) => { if (latest.current === id) setState({ data: r.data, meta: r.pagination ?? null, error: null, loading: false }) })
      .catch((e) => {
        if (latest.current === id) {
          setState((s) => (s.data === null ? { data: null, error: e.message, loading: false } : s))
        }
      })
  }), [url])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: true }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, loading: state.loading && state.data === null, reload }
}