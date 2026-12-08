import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'

export default function VenueEditor({ content, onChange, errors, path, idPrefix }) {
  function update(patch) {
    onChange({ ...content, ...patch })
  }

  return (
    <div className="space-y-3">
      <EditorField label="Address" htmlFor={`${idPrefix}-address`} error={errors[`${path}.address`]}>
        <input
          id={`${idPrefix}-address`}
          className={editorInputClass}
          value={content?.address ?? ''}
          maxLength={300}
          onChange={(event) => update({ address: event.target.value })}
          placeholder="Venue name and address, or Online event"
        />
      </EditorField>

      <EditorField
        label="Map link"
        htmlFor={`${idPrefix}-map-link`}
        error={errors[`${path}.mapLink`]}
        hint="Use a full http:// or https:// link."
      >
        <input
          id={`${idPrefix}-map-link`}
          type="url"
          className={editorInputClass}
          value={content?.mapLink ?? ''}
          maxLength={2048}
          onChange={(event) => update({ mapLink: event.target.value })}
          placeholder="https://maps.google.com/..."
        />
      </EditorField>

      <EditorField
        label="Notes"
        htmlFor={`${idPrefix}-notes`}
        error={errors[`${path}.notes`]}
        hint="Parking, entry instructions, or the meeting link for online events."
      >
        <textarea
          id={`${idPrefix}-notes`}
          rows={4}
          maxLength={2000}
          className={editorTextareaClass}
          value={content?.notes ?? ''}
          onChange={(event) => update({ notes: event.target.value })}
          placeholder="Anything visitors should know before arriving."
        />
      </EditorField>
    </div>
  )
}
