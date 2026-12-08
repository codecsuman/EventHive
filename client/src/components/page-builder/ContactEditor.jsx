import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'

export default function ContactEditor({ content, onChange, errors, path, idPrefix }) {
  function update(patch) {
    onChange({ ...content, ...patch })
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <EditorField label="Email" htmlFor={`${idPrefix}-email`} error={errors[`${path}.email`]}>
          <input
            id={`${idPrefix}-email`}
            type="email"
            className={editorInputClass}
            value={content?.email ?? ''}
            maxLength={254}
            onChange={(event) => update({ email: event.target.value })}
            placeholder="hello@example.com"
          />
        </EditorField>

        <EditorField
          label="Phone"
          htmlFor={`${idPrefix}-phone`}
          error={errors[`${path}.phone`]}
          hint="10 to 15 digits."
        >
          <input
            id={`${idPrefix}-phone`}
            type="tel"
            className={editorInputClass}
            value={content?.phone ?? ''}
            maxLength={30}
            onChange={(event) => update({ phone: event.target.value })}
            placeholder="9876543210"
          />
        </EditorField>
      </div>

      <EditorField label="Note" htmlFor={`${idPrefix}-note`} error={errors[`${path}.note`]}>
        <textarea
          id={`${idPrefix}-note`}
          rows={3}
          maxLength={2000}
          className={editorTextareaClass}
          value={content?.note ?? ''}
          onChange={(event) => update({ note: event.target.value })}
          placeholder="Best times to reach you, or another contact instruction."
        />
      </EditorField>
    </div>
  )
}
