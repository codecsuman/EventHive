import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'
import { MAX_SCHEDULE_ITEMS } from '../../utils/pageBuilder.js'

const emptyItem = () => ({ time: '', title: '', description: '' })

export default function ScheduleEditor({ content, onChange, errors, path, idPrefix }) {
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
        <p className="text-sm font-medium text-stone-700">Schedule items</p>
        <span className="text-xs text-stone-500">{items.length} / {MAX_SCHEDULE_ITEMS}</span>
      </div>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-500">
          No schedule items yet. Add the first session below.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Item {index + 1}
            </span>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-xs font-medium text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
            <EditorField label="Time" htmlFor={`${idPrefix}-item-${index}-time`} error={errors[`${path}.items.${index}.time`]}>
              <input
                id={`${idPrefix}-item-${index}-time`}
                className={editorInputClass}
                value={item.time}
                maxLength={50}
                onChange={(event) => updateItem(index, { time: event.target.value })}
                placeholder="09:00 – 10:00"
              />
            </EditorField>

            <EditorField label="Title" htmlFor={`${idPrefix}-item-${index}-title`} error={errors[`${path}.items.${index}.title`]}>
              <input
                id={`${idPrefix}-item-${index}-title`}
                className={editorInputClass}
                value={item.title}
                maxLength={150}
                onChange={(event) => updateItem(index, { title: event.target.value })}
                placeholder="Opening keynote"
              />
            </EditorField>
          </div>

          <EditorField
            label="Description"
            htmlFor={`${idPrefix}-item-${index}-description`}
            error={errors[`${path}.items.${index}.description`]}
            className="mt-3"
          >
            <textarea
              id={`${idPrefix}-item-${index}-description`}
              rows={2}
              maxLength={1000}
              className={editorTextareaClass}
              value={item.description}
              onChange={(event) => updateItem(index, { description: event.target.value })}
              placeholder="A short description of this session."
            />
          </EditorField>
        </div>
      ))}

      {errors[`${path}.items`] && (
        <p className="text-xs font-medium text-red-600">{errors[`${path}.items`]}</p>
      )}

      <button
        type="button"
        disabled={items.length >= MAX_SCHEDULE_ITEMS}
        onClick={() => onChange({ ...content, items: [...items, emptyItem()] })}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        + Add item
      </button>
    </div>
  )
}
