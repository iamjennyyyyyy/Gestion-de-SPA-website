import { useApi } from '../hooks/useApi'
import Modal from './Modal'
import FormModal from './FormModal'
import { Async } from './ui'

export default function LoadedFormModal({ url, buildFields, ...rest }) {
  const { data, loading, error, reload } = useApi(url)
  if (loading || error) {
    return (
      <Modal title={rest.title} onClose={rest.onClose}>
        <Async loading={loading} error={error} onRetry={reload}>{null}</Async>
      </Modal>
    )
  }
  return <FormModal {...rest} fields={buildFields(data)} />
}