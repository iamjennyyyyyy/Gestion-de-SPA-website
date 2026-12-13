import { authFetch } from './api'

const listeners = new Set()
let controller = null
let timer = null
let dirty = false
let hasOpened = false

export function onServerChange(fn) {
    listeners.add(fn)
    return () => { listeners.delete(fn) }
}

function notify() {
    if (document.hidden) { dirty = true; return }
    clearTimeout(timer)
    timer = setTimeout(() => listeners.forEach((fn) => fn()), 300)
}

document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dirty) { dirty = false; notify() }
})

async function connect(signal) {
    const res = await authFetch('GET', '/api/events', undefined, { signal })
    if (!res.ok || !res.body) throw new Error('stream')
    if (hasOpened) notify() // al reconectar, recupera lo que se pudo perder
    hasOpened = true

    const reader = res.body.getReader()
    const dec = new TextDecoder()
    let buf = ''
    for (;;) {
        const { done, value } = await reader.read()
        if (done) return
        buf += dec.decode(value, { stream: true })
        let i
        while ((i = buf.indexOf('\n\n')) !== -1) {
        const frame = buf.slice(0, i)
        buf = buf.slice(i + 2)
        if (frame.includes('event: change')) notify()
        }
    }
}

async function run(signal) {
    let delay = 1000
    while (!signal.aborted) {
        try {
        await connect(signal)
        delay = 1000
        } catch {
        if (signal.aborted) return
        delay = Math.min(delay * 2, 30000)
        }
        await new Promise((r) => setTimeout(r, delay))
    }
}

export function startRealtime() {
    if (controller) return
    controller = new AbortController()
    hasOpened = false
    run(controller.signal)
}

export function stopRealtime() {
    controller?.abort()
    controller = null
    clearTimeout(timer)
    dirty = false
}