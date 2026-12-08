import EditorField, { editorTextareaClass } from './EditorField.jsx'

export default function AboutEditor({ content, onChange, errors, path, idPrefix }) {
  const text = content?.text ?? ''
  const textId = `${idPrefix}-text`

  return (
    <EditorField
      label="About text"
      htmlFor={textId}
      error={errors[`${path}.text`]}
      hint="Line breaks are preserved on the page."
    >
      <textarea
        id={textId}
        rows={8}
        maxLength={5000}
        className={editorTextareaClass}
        value={text}
        onChange={(event) => onChange({ ...content, text: event.target.value })}
        placeholder="Tell visitors what makes this event special."
      />
    </EditorField>
  )
}
