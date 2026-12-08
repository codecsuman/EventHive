import EditorField, { editorInputClass, editorTextareaClass } from './EditorField.jsx'
import { MAX_HIGHLIGHTS } from '../../utils/pageBuilder.js'

export default function PageHeroEditor({ pageContent, onChange, errors, event }) {
  const highlights = pageContent.highlights ?? []

  function updateHighlight(index, value) {
    onChange({
      highlights: highlights.map((highlight, highlightIndex) => (
        highlightIndex === index ? value : highlight
      )),
    })
  }

  function removeHighlight(index) {
    onChange({ highlights: highlights.filter((_, highlightIndex) => highlightIndex !== index) })
  }

  function addHighlight() {
    if (highlights.length >= MAX_HIGHLIGHTS) return
    onChange({ highlights: [...highlights, ''] })
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-stone-900">Hero</h2>
          <p className="mt-1 text-sm text-stone-500">
            The first thing visitors see at the top of the page.
          </p>
        </div>
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
          Page header
        </span>
      </div>

      <div className="mt-4 space-y-4">
        <EditorField
          label="Heading"
          htmlFor="hero-heading"
          error={errors['pageContent.heroHeading']}
          hint="Leave blank to use the event name."
        >
          <input
            id="hero-heading"
            className={editorInputClass}
            value={pageContent.heroHeading ?? ''}
            maxLength={150}
            onChange={(event) => onChange({ heroHeading: event.target.value })}
            placeholder={event?.name ?? 'Event name'}
          />
        </EditorField>

        <EditorField
          label="Subheading"
          htmlFor="hero-subheading"
          error={errors['pageContent.heroSubheading']}
        >
          <textarea
            id="hero-subheading"
            rows={3}
            maxLength={300}
            className={editorTextareaClass}
            value={pageContent.heroSubheading ?? ''}
            onChange={(event) => onChange({ heroSubheading: event.target.value })}
            placeholder="A short line that tells visitors why they should attend."
          />
        </EditorField>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              Highlights
            </p>
            <span className="text-xs text-stone-500">{highlights.length} / {MAX_HIGHLIGHTS}</span>
          </div>

          {highlights.length === 0 && (
            <p className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-3 text-sm text-stone-500">
              Add short highlights such as “Hands-on workshops” or “Free lunch”.
            </p>
          )}

          <div className="space-y-2">
            {highlights.map((highlight, index) => (
              <div key={index}>
                <div className="flex items-center gap-2">
                  <input
                    id={`hero-highlight-${index}`}
                    aria-label={`Highlight ${index + 1}`}
                    className={editorInputClass}
                    value={highlight}
                    maxLength={100}
                    onChange={(event) => updateHighlight(index, event.target.value)}
                    placeholder="Short highlight"
                  />
                  <button
                    type="button"
                    onClick={() => removeHighlight(index)}
                    className="shrink-0 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-red-600 transition hover:border-red-300 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
                {errors[`pageContent.highlights.${index}`] && (
                  <p className="mt-1 text-xs font-medium text-red-600">
                    {errors[`pageContent.highlights.${index}`]}
                  </p>
                )}
              </div>
            ))}
          </div>

          {errors['pageContent.highlights'] && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors['pageContent.highlights']}</p>
          )}

          <button
            type="button"
            disabled={highlights.length >= MAX_HIGHLIGHTS}
            onClick={addHighlight}
            className="mt-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition hover:border-amber-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            + Add highlight
          </button>
        </div>

        <EditorField
          label="Button text"
          htmlFor="hero-cta"
          error={errors['pageContent.ctaText']}
          hint="The main call to action on the page."
        >
          <input
            id="hero-cta"
            className={editorInputClass}
            value={pageContent.ctaText ?? ''}
            maxLength={40}
            onChange={(event) => onChange({ ctaText: event.target.value })}
            placeholder="Register Now"
          />
        </EditorField>
      </div>
    </section>
  )
}
