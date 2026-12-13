import Dialog from './MigrateDeleteDialog'
import { api } from '../lib/api'

export function migrateDelete({
  endpoint,
  idField,
  nameOf,
  entity,
  done,
  message,
  selectLabel,
  required = () => false,
}) {
  return function renderDelete(row, { data, close, reload, toast }) {
    const options = data
      .filter((r) => r[idField] !== row[idField] && r.activo !== false)
      .map((r) => ({
        value: r[idField],
        label: nameOf(r),
      }))

    return (
      <Dialog
        title={`Eliminar ${entity}`}
        message={message(row)}
        options={options}
        selectLabel={selectLabel}
        required={required(row)}
        onClose={close}
        onDelete={async (dest) => {
          await api.del(
            `${endpoint}/${row[idField]}${dest ? `?migrarA=${dest}` : ''}`
          )
          toast(done)
          reload()
        }}
      />
    )
  }
}