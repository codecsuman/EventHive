import EditorField, { editorInputClass } from './EditorField.jsx'
import { MAX_SPONSORS } from '../../utils/pageBuilder.js'

const emptyItem = () => ({ name: '', logo: '', link: '' })

export default function SponsorsEditor({ content, onChange, errors, path, idPrefix }) {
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
        <p className="text-sm font-medium text-stone-700">Sponsors</p>
        <span className="text-xs text-stone-500">{items.length} / {MAX_SPONSORS}</span>
      </div>
      <p className="text-xs text-stone-500">Sponsor logos will be added in Phase 4B.</p>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-500">
          No sponsors yet. Add the first sponsor below.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Sponsor {index + 1}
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
                placeholder="Sponsor name"
              />
            </EditorField>

            <EditorField
              label="Website link"
              htmlFor={`${idPrefix}-item-${index}-link`}
              error={errors[`${path}.items.${index}.link`]}
            >
              <input
                id={`${idPrefix}-item-${index}-link`}
                type="url"
                className={editorInputClass}
                value={item.link}
                maxLength={2048}
                onChange={(event) => updateItem(index, { link: event.target.value })}
                placeholder="https://example.com"
              />
            </EditorField>
          </div>
        </div>
      ))}

      {errors[`${path}.items`] && (
        <p className="text-xs font-medium text-red-600">{errors[`${path}.items`]}</p>
      )}

      <button
        type="button"
        disabled={items.length >= MAX_SPONSORS}
        onClick={() => onChange({ ...content, items: [...items, emptyItem()] })}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        + Add sponsor
      </button>
    </div>
  )
}
