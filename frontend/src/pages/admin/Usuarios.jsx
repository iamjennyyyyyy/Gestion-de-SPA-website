import { useState } from 'react'
import { useApi } from '../../hooks/useApi'
import { useAuth } from '../../auth/AuthContext'
import { api } from '../../lib/api'
import { Async, EmptyState, CountBadge } from '../../components/ui'
import FormModal from '../../components/FormModal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { useToast } from '../../components/Toast'
import { formatDateShort } from '../../lib/format'
import { password, username } from '../../lib/validators'

const ROLES = [
  { value: 'dependiente', label: 'Dependiente' },
  { value: 'administrador', label: 'Administrador' },
]
const sameAs = (other) => (v, all) => (v === all[other] ? '' : 'Las contraseñas no coinciden')

export default function Usuarios() {
  const { user } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload } = useApi('/api/auth/usuarios')
  const [modal, setModal] = useState(null) // { type: 'new'|'rol'|'pass'|'activo', u }
  const close = () => setModal(null)
  const done = (msg) => { toast(msg); reload() }

  const newFields = [
    { name: 'username', label: 'Usuario', type: 'text', required: true, validate: username },
    { name: 'rol', label: 'Rol', type: 'select', required: true, options: ROLES },
    { name: 'contrasena', label: 'Contraseña', type: 'password', required: true, validate: password, hint: 'Mínimo 8 caracteres' },
    { name: 'confirmar', label: 'Repetir contraseña', type: 'password', required: true, validate: sameAs('contrasena') },
  ]
  const passFields = [
    { name: 'contrasena', label: 'Nueva contraseña', type: 'password', required: true, validate: password },
    { name: 'confirmar', label: 'Repetir contraseña', type: 'password', required: true, validate: sameAs('contrasena') },
  ]

  return (
    <>
      <Async loading={loading} error={error} onRetry={reload}>
        <div className="flex items-center justify-between mb-5">
          <CountBadge>{data?.length ?? 0}</CountBadge>
          <button onClick={() => setModal({ type: 'new' })}
            className="px-4 py-2 bg-brand hover:bg-brand-600 text-white text-sm font-medium rounded-xl shadow-sm">
            <i className="fa-solid fa-user-plus mr-1.5" />Nuevo usuario
          </button>
        </div>

        {!data?.length ? <EmptyState icon="fa-user-shield" title="Sin usuarios" /> : (
          <div className="bg-white rounded-2xl border border-line shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-line text-left text-xs uppercase tracking-wider text-muted">
                  <th className="py-3 px-4">Usuario</th><th className="py-3 px-4">Rol</th>
                  <th className="py-3 px-4">Estado</th><th className="py-3 px-4">Creado</th><th className="py-3 px-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.map((u) => {
                  const yo = u.idusuario === user.id
                  return (
                    <tr key={u.idusuario} className={`hover:bg-slate-50 ${u.activo ? '' : 'opacity-60'}`}>
                      <td className="py-3 px-4 font-medium text-ink">
                        {u.username}{yo && <span className="ml-2 text-xs text-muted">(tú)</span>}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
                          u.rol === 'administrador' ? 'bg-brand-50 text-brand-700 border-brand-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                          {u.rol}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-xs font-semibold ${u.activo ? 'text-emerald-600' : 'text-gray-400'}`}>
                          {u.activo ? 'Activo' : 'Desactivado'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-muted">{formatDateShort(u.created_at)}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-1.5 justify-end">
                          <button onClick={() => setModal({ type: 'rol', u })} disabled={yo} aria-label="Cambiar rol" title="Cambiar rol"
                            className="p-1.5 text-muted hover:text-brand hover:bg-brand-50 rounded-lg disabled:opacity-30">
                            <i className="fa-solid fa-user-gear" />
                          </button>
                          <button onClick={() => setModal({ type: 'pass', u })} aria-label="Restablecer contraseña" title="Restablecer contraseña"
                            className="p-1.5 text-muted hover:text-amber-600 hover:bg-amber-50 rounded-lg">
                            <i className="fa-solid fa-key" />
                          </button>
                          <button onClick={() => setModal({ type: 'activo', u })} disabled={yo && u.activo}
                            aria-label={u.activo ? 'Desactivar' : 'Activar'} title={u.activo ? 'Desactivar' : 'Activar'}
                            className="p-1.5 text-muted hover:text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-30">
                            <i className={`fa-solid ${u.activo ? 'fa-user-slash' : 'fa-user-check'}`} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Async>

      {modal?.type === 'new' && (
        <FormModal title="Nuevo usuario" fields={newFields} submitLabel="Crear"
          onSubmit={async ({ username, rol, contrasena }) => {
            await api.post('/api/auth/usuarios', { username, rol, contrasena })
            done('Usuario creado')
          }} onClose={close} />
      )}
      {modal?.type === 'rol' && (
        <FormModal title={`Rol de ${modal.u.username}`}
          fields={[{ name: 'rol', label: 'Rol', type: 'select', required: true, options: ROLES }]}
          initial={{ rol: modal.u.rol }}
          onSubmit={async ({ rol }) => { await api.put(`/api/auth/usuarios/${modal.u.idusuario}/rol`, { rol }); done('Rol actualizado') }}
          onClose={close} />
      )}
      {modal?.type === 'pass' && (
        <FormModal title={`Nueva contraseña para ${modal.u.username}`} fields={passFields} submitLabel="Restablecer"
          onSubmit={async ({ contrasena }) => {
            await api.put(`/api/auth/usuarios/${modal.u.idusuario}/password`, { contrasena })
            toast('Contraseña restablecida')
          }} onClose={close} />
      )}
      {modal?.type === 'activo' && (
        <ConfirmDialog title={modal.u.activo ? 'Desactivar usuario' : 'Activar usuario'}
          confirmLabel={modal.u.activo ? 'Desactivar' : 'Activar'}
          message={modal.u.activo
            ? `${modal.u.username} no podrá iniciar sesión y su sesión actual se cerrará.`
            : `${modal.u.username} podrá volver a iniciar sesión.`}
          onConfirm={async () => {
            await api.put(`/api/auth/usuarios/${modal.u.idusuario}/activo`, { activo: !modal.u.activo })
            done(modal.u.activo ? 'Usuario desactivado' : 'Usuario activado')
          }} onClose={close} />
      )}
    </>
  )
}