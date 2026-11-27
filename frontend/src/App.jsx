import { useState } from 'react'

export default function App() {
  const [out, setOut] = useState('sin probar')

  async function probar() {
    const r = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'TU_USUARIO', contrasena: 'TU_PASSWORD' }),
    })
    setOut(r.status + ' ' + JSON.stringify(await r.json()))
  }

  return (
    <div className="p-8">
      <button onClick={probar} className="px-4 py-2 bg-menta text-white rounded-xl">
        Probar login
      </button>
      <pre className="mt-4 text-xs break-all whitespace-pre-wrap">{out}</pre>
    </div>
  )
}