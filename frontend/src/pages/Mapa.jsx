import { NEGOCIO } from '../config/negocio'

const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(NEGOCIO.direccion)}`

const filas = [
  { icon: 'fa-location-dot', label: 'Dirección', value: NEGOCIO.direccion },
  { icon: 'fa-phone', label: 'Teléfono', value: NEGOCIO.telefono, href: `tel:${NEGOCIO.telefono.replace(/[^\d+]/g, '')}` },
  { icon: 'fa-envelope', label: 'Email', value: NEGOCIO.email, href: `mailto:${NEGOCIO.email}` },
  { icon: 'fa-clock', label: 'Horario', value: NEGOCIO.horario },
]

export default function Mapa() {
  return (
    <div className="grid lg:grid-cols-5 gap-5">
      <section className="lg:col-span-3 bg-white rounded-2xl border border-line shadow-sm p-8 text-center">
        <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-brand-50 flex items-center justify-center">
          <i className="fa-solid fa-location-dot text-brand text-2xl" />
        </div>
        <p className="font-semibold text-ink">{NEGOCIO.nombre}</p>
        <p className="text-sm text-muted mt-1">{NEGOCIO.direccion}</p>
        <a href={maps} target="_blank" rel="noopener noreferrer"
          className="inline-block mt-5 px-5 py-2.5 bg-brand hover:bg-brand-600 text-white rounded-xl text-sm font-medium">
          <i className="fa-solid fa-map-location-dot mr-2" />Abrir en Google Maps
        </a>
      </section>

      <div className="lg:col-span-2 space-y-4">
        <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
          <h4 className="font-semibold text-ink mb-4"><i className="fa-solid fa-address-card text-brand mr-2" />Contacto</h4>
          <ul className="space-y-3 text-sm">
            {filas.map((f) => (
              <li key={f.label} className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center shrink-0">
                  <i className={`fa-solid ${f.icon} text-brand text-xs`} />
                </div>
                <div className="min-w-0">
                  <p className="font-medium text-ink">{f.label}</p>
                  {f.href
                    ? <a href={f.href} className="text-xs text-brand break-all">{f.value}</a>
                    : <p className="text-xs text-muted">{f.value}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {NEGOCIO.redes.length > 0 && (
          <section className="bg-white rounded-2xl border border-line shadow-sm p-5">
            <h4 className="font-semibold text-ink mb-4">Redes sociales</h4>
            <div className="flex gap-3">
              {NEGOCIO.redes.map((r) => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" aria-label={r.label}
                  className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center text-brand hover:bg-brand-100">
                  <i className={`fa-brands ${r.icon}`} />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}