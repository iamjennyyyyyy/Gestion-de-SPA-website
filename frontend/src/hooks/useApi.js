import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

// Si la url cambia con el componente montado, ponle `key={url}` al componente
// que lo usa para que el estado se reinicie.
export function useApi(url) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    api.get(url)
      .then((r) => { if (!cancelled) setState({ data: r.data, error: null, loading: false }) })
      .catch((e) => { if (!cancelled) setState({ data: null, error: e.message, loading: false }) })
    return () => { cancelled = true }
  }, [url, tick])

  const reload = useCallback(() => {
    setState((s) => ({ ...s, error: null, loading: true }))
    setTick((t) => t + 1)
  }, [])

  return { ...state, loading: state.loading && state.data === null, reload }
}