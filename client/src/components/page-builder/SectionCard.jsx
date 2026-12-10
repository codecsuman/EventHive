import AboutEditor from './AboutEditor.jsx'
import ContactEditor from './ContactEditor.jsx'
import FaqsEditor from './FaqsEditor.jsx'
import ScheduleEditor from './ScheduleEditor.jsx'
import SpeakersEditor from './SpeakersEditor.jsx'
import SponsorsEditor from './SponsorsEditor.jsx'
import VenueEditor from './VenueEditor.jsx'
import { sectionTypeLabel } from '../../utils/pageBuilder.js'

const EDITORS = {
  about: AboutEditor,
  schedule: ScheduleEditor,
  speakers: SpeakersEditor,
  sponsors: SponsorsEditor,
  venue: VenueEditor,
  faqs: FaqsEditor,
  contact: ContactEditor,
}

export default function SectionCard({
  section,
  index,
  total,
  expanded,
  onToggle,
  onUpdate,
  onMove,
  onRemove,
  errors = {},
}) {
  const Editor = EDITORS[section.type]
  const typeLabel = sectionTypeLabel(section.type)
  const titleId = `section-title-${section.tempId}`
  const visibleId = `section-visible-${section.tempId}`
  const titleError = errors[`sections.${index}.title`]

  return (
    <article
      className={`overflow-hidden rounded-2xl border shadow-card transition duration-200 ${
        section.visible ? 'border-stone-200/80 bg-white' : 'border-stone-200 bg-stone-50'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label={expanded ? `Collapse ${typeLabel} section` : `Expand ${typeLabel} section`}
          aria-expanded={expanded}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-stone-600 shadow-sm transition hover:border-amber-300 hover:text-stone-900"
        >
          <span className={`inline-block transition-transform ${expanded ? 'rotate-90' : ''}`}>
            ▸
          </span>
        </button>

        <span className="shrink-0 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-600">
          {typeLabel}
        </span>

        <input
          id={titleId}
          aria-label={`${typeLabel} section title`}
          className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-semibold text-stone-900 outline-none transition hover:border-stone-300 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-100"
          value={section.title}
          maxLength={100}
          onChange={(event) => onUpdate({ title: event.target.value })}
        />

        <label
          htmlFor={visibleId}
          className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-700 transition hover:border-stone-300"
        >
          <input
            id={visibleId}
            type="checkbox"
            checked={section.visible}
            onChange={(event) => onUpdate({ visible: event.target.checked })}
            className="h-3.5 w-3.5 rounded border-stone-300 text-amber-600 focus:ring-amber-500"
          />
          Visible
        </label>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            aria-label={`Move ${typeLabel} section up`}
            className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 bg-white text-sm text-stone-600 shadow-sm transition hover:border-amber-300 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ↑
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            aria-label={`Move ${typeLabel} section down`}
            className="grid h-8 w-8 place-items-center rounded-lg border border-stone-200 bg-white text-sm text-stone-600 shadow-sm transition hover:border-amber-300 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            ↓
          </button>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${typeLabel} section`}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 shadow-sm transition hover:border-red-300 hover:bg-red-50 hover:text-red-700"
          >
            Remove
          </button>
        </div>
      </div>

      {titleError && <p className="px-3 pb-2 text-xs font-medium text-red-600">{titleError}</p>}

      {expanded && (
        <div className="border-t border-stone-200 bg-white p-4">
          {Editor ? (
            <Editor
              content={section.content}
              onChange={(content) => onUpdate({ content })}
              errors={errors}
              path={`sections.${index}.content`}
              idPrefix={`section-${section.tempId}`}
            />
          ) : (
            <p className="text-sm text-red-600">This section type is not supported.</p>
          )}
        </div>
      )}
    </article>
  )
}
