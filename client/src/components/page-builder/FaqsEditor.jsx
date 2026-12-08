import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'
import { MAX_FAQS } from '../../utils/pageBuilder.js'

const emptyItem = () => ({ question: '', answer: '' })

export default function FaqsEditor({ content, onChange, errors, path, idPrefix }) {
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
        <p className="text-sm font-medium text-stone-700">Questions</p>
        <span className="text-xs text-stone-500">{items.length} / {MAX_FAQS}</span>
      </div>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-500">
          No questions yet. Add the first question below.
        </p>
      )}

      {items.map((item, index) => (
        <div key={index} className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Question {index + 1}
            </span>
            <button
              type="button"
              onClick={() => removeItem(index)}
              className="text-xs font-medium text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </div>

          <EditorField label="Question" htmlFor={`${idPrefix}-item-${index}-question`} error={errors[`${path}.items.${index}.question`]}>
            <input
              id={`${idPrefix}-item-${index}-question`}
              className={editorInputClass}
              value={item.question}
              maxLength={300}
              onChange={(event) => updateItem(index, { question: event.target.value })}
              placeholder="Can I transfer my ticket?"
            />
          </EditorField>

          <EditorField
            label="Answer"
            htmlFor={`${idPrefix}-item-${index}-answer`}
            error={errors[`${path}.items.${index}.answer`]}
            className="mt-3"
          >
            <textarea
              id={`${idPrefix}-item-${index}-answer`}
              rows={3}
              maxLength={2000}
              className={editorTextareaClass}
              value={item.answer}
              onChange={(event) => updateItem(index, { answer: event.target.value })}
              placeholder="A clear, short answer."
            />
          </EditorField>
        </div>
      ))}

      {errors[`${path}.items`] && (
        <p className="text-xs font-medium text-red-600">{errors[`${path}.items`]}</p>
      )}

      <button
        type="button"
        disabled={items.length >= MAX_FAQS}
        onClick={() => onChange({ ...content, items: [...items, emptyItem()] })}
        className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        + Add question
      </button>
    </div>
  )
}
