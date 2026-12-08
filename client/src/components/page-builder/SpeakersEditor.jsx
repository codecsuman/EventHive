import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'
import { MAX_SPEAKERS } from '../../utils/pageBuilder.js'

const emptyItem = () => ({ name: '', role: '', bio: '', photo: '' })

export default function SpeakersEditor({ content, onChange, errors, path, idPrefix }) {
  const items = content?.items ?? []

  function updateItem(index, patch) {
    onChange({
      ...content,
      items: items.map((item, itemIndex) => (
        itemIndex === index ? { ...item, ...patch } : item
      )),
    })
  }

  function removeItem(index) {
    onChange({ ...content, items: items.filter((_, itemIndex) => itemIndex !== index) })
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-stone-700">Speakers</p>
        <span className="text-xs text-stone-500">{items.length} / {MAX_SPEAKERS}</span>
      </div>
      <p className="text-xs text-stone-500">Speaker photos will be added in Phase 4B.</p>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-500">
          No speakers yet. Add the first speaker below.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Speaker {index + 1}
            </span>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-xs font-medium text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <EditorField label="Name" htmlFor={`${idPrefix}-item-${index}-name`} error={errors[`${path}.items.${index}.name`]}>
              <input
                id={`${idPrefix}-item-${index}-name`}
                className={editorInputClass}
                value={item.name}
                maxLength={100}
                onChange={(event) => updateItem(index, { name: event.target.value })}
                placeholder="Speaker name"
              />
            </EditorField>

            <EditorField label="Role" htmlFor={`${idPrefix}-item-${index}-role`} error={errors[`${path}.items.${index}.role`]}>
              <input
                id={`${idPrefix}-item-${index}-role`}
                className={editorInputClass}
                value={item.role}
                maxLength={100}
                onChange={(event) => updateItem(index, { role: event.target.value })}
                placeholder="Founder, Example Co."
              />
            </EditorField>
          </div>

          <EditorField
            label="Short bio"
            htmlFor={`${idPrefix}-item-${index}-bio`}
            error={errors[`${path}.items.${index}.bio`]}
            className="mt-3"
          >
            <textarea
              id={`${idPrefix}-item-${index}-bio`}
              rows={3}
              maxLength={1000}
              className={editorTextareaClass}
              value={item.bio}
              onChange={(event) => updateItem(index, { bio: event.target.value })}
              placeholder="A few lines about the speaker."
            />
          </EditorField>
        </div>
      ))}

      {errors[`${path}.items`] && (
        <p className="text-xs font-medium text-red-600">{errors[`${path}.items`]}</p>
      )}

      <button
        type="button"
        disabled={items.length >= MAX_SPEAKERS}
        onClick={() => onChange({ ...content, items: [...items, emptyItem()] })}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        + Add speaker
      </button>
    </div>
  )
}
