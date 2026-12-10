export const editorInputClass =
  'input'

export const editorTextareaClass = `${editorInputClass} min-h-24 resize-y`

export default function EditorField({
  label,
  htmlFor,
  error,
  hint,
  children,
  className = '',
}) {
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600"
        >
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && <p className="field-error text-xs">{error}</p>}
    </div>
  )
}
