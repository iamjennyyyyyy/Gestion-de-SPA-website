import { useState } from 'react'
import { useApi } from '../hooks/useApi'
import { Async } from './ui'
import FormModal from './FormModal'
import LoadedFormModal from './LoadedFormModal'
import ConfirmDialog from './ConfirmDialog'
import { useToast } from './Toast'

// add:    { title, url, buildFields(todos, actuales), submit(payload), done }
// edit:   { title, fields, submit(payload, item), done, icon?, label? }
// remove: { title, message(item), submit(item), done }
// footer: (items) => JSX
export default function RelationList({ title, icon, url, itemKey, renderItem, empty = 'Sin elementos', add, edit, remove, footer, onChange }) {
  const { data, loading, error, reload } = useApi(url)
  const toast = useToast()
  const [modal, setModal] = useState(null)
  const items = data ?? []
  const close = () => setModal(null)
  const changed = (msg) => { toast(msg); reload(); onChange?.() }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h5 className="text-xs font-semibold text-muted uppercase tracking-wider">
          <i className={`fa-solid ${icon} text-brand mr-1`} />{title} ({items.length})
        </h5>
        {add && (
          <button onClick={() => setModal({ type: 'add' })} className="text-xs text-brand hover:text-brand-600 font-medium">
            <i className="fa-solid fa-plus" /> Agregar
          </button>
        )}
      </div>

      <Async loading={loading} error={error} onRetry={reload}>
        {items.length === 0 ? (
          <p className="text-xs text-muted py-2">{empty}</p>
        ) : (
          <ul className="space-y-1.5">
            {items.map((it) => (
              <li key={itemKey(it)} className="flex items-center justify-between gap-2 px-3 py-2 bg-white rounded-xl border border-line text-sm">
                <div className="min-w-0">{renderItem(it)}</div>
                <div className="flex gap-1 shrink-0">
                  {edit && (
                    <button onClick={() => setModal({ type: 'edit', item: it })} aria-label={edit.label ?? 'Editar'}
                      className="p-1 text-muted hover:text-brand rounded-lg">
                      <i className={`fa-solid ${edit.icon ?? 'fa-pen-to-square'}`} />
                    </button>
                  )}
                  {remove && (
                    <button onClick={() => setModal({ type: 'remove', item: it })} aria-label="Quitar"
                      className="p-1 text-red-400 hover:text-red-600 rounded-lg">
                      <i className="fa-solid fa-circle-xmark" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Async>
      {footer?.(items)}

      {modal?.type === 'add' && (
        <LoadedFormModal url={add.url} title={add.title} submitLabel="Agregar"
          buildFields={(all) => add.buildFields(all, items)}
          onSubmit={async (p) => { await add.submit(p); changed(add.done) }}
          onClose={close} />
      )}
      {modal?.type === 'edit' && (
        <FormModal title={edit.title} fields={edit.fields} initial={modal.item}
          onSubmit={async (p) => { await edit.submit(p, modal.item); changed(edit.done) }}
          onClose={close} />
      )}
      {modal?.type === 'remove' && (
        <ConfirmDialog title={remove.title} message={remove.message(modal.item)} confirmLabel="Quitar"
          onConfirm={async () => { await remove.submit(modal.item); changed(remove.done) }}
          onClose={close} />
      )}
    </div>
  )
}