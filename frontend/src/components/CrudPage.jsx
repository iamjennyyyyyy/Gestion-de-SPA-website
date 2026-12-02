
import { Fragment, useState } from 'react'
import { useApi } from '../hooks/useApi'
import { api } from '../lib/api'
import { Async, EmptyState, CountBadge } from './ui'
import FormModal from './FormModal'
import ConfirmDialog from './ConfirmDialog'
import { useToast } from './Toast'

// endpoint, idField, entity, feminine, columns, fields
// toForm(fila)                  valores iniciales si la API usa otros nombres
// searchable(fila)              texto sobre el que busca el filtro
// renderDelete(fila, {data, close, reload, toast}) reemplaza confirmación simple
// renderExpanded(fila, {data, reload}) panel desplegable por fila
export default function CrudPage({
  endpoint,
  idField,
  entity,
  feminine = false,
  table,
  columns,
  fields,
  toForm,
  searchable,
  renderExpanded,
  deleteMessage,
  renderDelete,
  canDelete = true,
}) {
  const { data, loading, error, reload } = useApi(endpoint)
  const toast = useToast()

  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [open, setOpen] = useState(null)
  const [q, setQ] = useState('')

  const o = feminine ? 'a' : 'o'
  const term = q.trim().toLowerCase()

  const rows = (data ?? []).filter(
    (r) => !searchable || !term || searchable(r).toLowerCase().includes(term)
  )

  async function save(payload) {
    if (editing === 'new') {
      await api.post(endpoint, payload)
      toast(`${cap(entity)} cread${o}`)
    } else {
      await api.put(`${endpoint}/${editing[idField]}`, payload)
      toast(`${cap(entity)} actualizad${o}`)
    }

    reload()
  }

  async function remove() {
    await api.del(`${endpoint}/${deleting[idField]}`)
    toast(`${cap(entity)} eliminad${o}`)
    reload()
  }

  return (
    <>
      <Async loading={loading} error={error} onRetry={reload}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
          <CountBadge>{rows.length}</CountBadge>

          {searchable && (
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar..."
              aria-label="Buscar"
              className="flex-1 px-4 py-2 border border-line rounded-xl text-sm bg-white focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          )}

          <button
            onClick={() => setEditing('new')}
            className="sm:ml-auto px-4 py-2 bg-brand hover:bg-brand-600 text-white text-sm font-medium rounded-xl shadow-sm"
          >
            <i className="fa-solid fa-plus mr-1.5" />
            Agregar
          </button>
        </div>

        {!data?.length ? (
          <EmptyState
            title={`No hay ${entity}s registrad${o}s`}
            hint="Usa el botón Agregar para crear el primero."
          />
        ) : rows.length === 0 ? (
          <EmptyState
            icon="fa-magnifying-glass"
            title="Sin resultados"
            hint="Prueba con otra búsqueda."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-line shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-line text-left text-xs uppercase tracking-wider text-muted">
                  {renderExpanded && <th className="w-8" />}

                  {columns.map((c) => (
                    <th key={c.header} className="py-3 px-4">
                      {c.header}
                    </th>
                  ))}

                  <th className="py-3 px-4" />
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => {
                  const id = row[idField]
                  const isOpen = open === id

                  return (
                    <Fragment key={id}>
                      <tr className="hover:bg-slate-50">
                        {renderExpanded && (
                          <td className="py-3 pl-4 w-8">
                            <button
                              onClick={() => setOpen(isOpen ? null : id)}
                              aria-expanded={isOpen}
                              aria-label="Mostrar detalle"
                              className="text-muted hover:text-ink"
                            >
                              <i
                                className={`fa-solid fa-chevron-down transition-transform ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          </td>
                        )}

                        {columns.map((c) => (
                          <td
                            key={c.header}
                            className="py-3 px-4 text-ink"
                          >
                            {c.render(row)}
                          </td>
                        ))}

                        <td className="py-3 px-4">
                          <div className="flex gap-1.5 justify-end">
                            <button
                              onClick={() => setEditing(row)}
                              aria-label={`Editar ${entity}`}
                              className="p-1.5 text-muted hover:text-brand hover:bg-brand-50 rounded-lg"
                            >
                              <i className="fa-solid fa-pen-to-square" />
                            </button>

                            {canDelete && (
                              <button
                                onClick={() => setDeleting(row)}
                                aria-label={`Eliminar ${entity}`}
                                className="p-1.5 text-muted hover:text-red-500 hover:bg-red-50 rounded-lg"
                              >
                                <i className="fa-solid fa-trash-can" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {renderExpanded && isOpen && (
                        <tr>
                          <td
                            colSpan={columns.length + 2}
                            className="bg-slate-50 p-4"
                          >
                            {renderExpanded(row, { data, reload })}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Async>

      {editing && (
        <FormModal
          title={
            editing === 'new'
              ? `Nuev${o} ${entity}`
              : `Editar ${entity}`
          }
          fields={fields}
          initial={
            editing === 'new'
              ? null
              : toForm
                ? toForm(editing)
                : editing
          }
          submitLabel={editing === 'new' ? 'Crear' : 'Guardar cambios'}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting &&
        (renderDelete
          ? renderDelete(deleting, {
              data,
              close: () => setDeleting(null),
              reload,
              toast,
            })
          : (
            <ConfirmDialog
              title={`Eliminar ${entity}`}
              message={
                deleteMessage ??
                (table
                  ? 'Dejará de aparecer en listas y selectores. Se conserva solo para el historial; sus asociaciones se eliminan. Podrás restaurarlo desde «Mostrar eliminados».'
                  : 'Esta acción no se puede deshacer.')
              }
              onConfirm={remove}
              onClose={() => setDeleting(null)}
            />
          ))}
    </>
  )
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
