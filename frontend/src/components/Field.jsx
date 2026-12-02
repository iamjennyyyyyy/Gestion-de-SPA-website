export default function Field({ label, htmlFor, required, error, hint, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-muted mb-1.5">
          {label}{required && ' *'}
        </label>
      )}
      {children}
      {error
        ? <p className="text-xs text-red-500 mt-1">{error}</p>
        : hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  )
}