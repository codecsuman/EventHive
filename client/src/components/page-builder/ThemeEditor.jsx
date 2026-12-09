import EditorField, { editorInputClass } from './EditorField.jsx'
import {
  DEFAULT_THEME,
  THEME_BUTTON_STYLES,
  THEME_FONTS,
  THEME_PAGE_MODES,
  THEME_TEMPLATES,
} from '../../utils/theme.js'

const PRESET_COLORS = ['#2563EB', '#0F766E', '#B45309', '#BE123C', '#6D28D9', '#0F172A']

export default function ThemeEditor({ theme, onChange, errors = {} }) {
  function update(patch) {
    onChange({ ...theme, ...patch })
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-stone-900">Theme</h2>
          <p className="mt-1 text-sm text-stone-500">
            Change the page colours, font and overall appearance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => update(DEFAULT_THEME)}
          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
        >
          Reset theme
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <EditorField
          label="Template"
          htmlFor="theme-template"
          error={errors['theme.template']}
          hint="Classic is the built-in responsive template."
        >
          <select
            id="theme-template"
            className={editorInputClass}
            value={theme.template}
            onChange={(event) => update({ template: event.target.value })}
          >
            {THEME_TEMPLATES.map((template) => (
              <option key={template.value} value={template.value}>
                {template.label}
              </option>
            ))}
          </select>
        </EditorField>

        <EditorField
          label="Font"
          htmlFor="theme-font"
          error={errors['theme.fontFamily']}
        >
          <select
            id="theme-font"
            className={editorInputClass}
            value={theme.fontFamily}
            onChange={(event) => update({ fontFamily: event.target.value })}
          >
            {THEME_FONTS.map((font) => (
              <option key={font} value={font}>{font}</option>
            ))}
          </select>
        </EditorField>

        <EditorField
          label="Primary colour"
          htmlFor="theme-color"
          error={errors['theme.primaryColor']}
          hint="Used for buttons, links and accents."
          className="sm:col-span-2"
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="theme-color-picker"
              type="color"
              aria-label="Pick a primary colour"
              value={/^#[0-9A-Fa-f]{6}$/.test(theme.primaryColor) ? theme.primaryColor : DEFAULT_THEME.primaryColor}
              onChange={(event) => update({ primaryColor: event.target.value.toUpperCase() })}
              className="h-10 w-12 cursor-pointer rounded-lg border border-stone-300 bg-white p-1"
            />
            <input
              id="theme-color"
              className={`${editorInputClass} max-w-36 font-mono uppercase`}
              value={theme.primaryColor}
              maxLength={7}
              onChange={(event) => update({ primaryColor: event.target.value })}
              placeholder="#2563EB"
            />
            <div className="flex flex-wrap gap-1.5">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => update({ primaryColor: color })}
                  aria-label={`Use colour ${color}`}
                  aria-pressed={theme.primaryColor.toLowerCase() === color.toLowerCase()}
                  className={`h-8 w-8 rounded-full border-2 transition ${
                    theme.primaryColor.toLowerCase() === color.toLowerCase()
                      ? 'border-stone-900'
                      : 'border-white ring-1 ring-stone-300'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
        </EditorField>

        <EditorField
          label="Page mode"
          error={errors['theme.pageMode']}
          hint="Dark mode suits evening or entertainment events."
        >
          <div className="flex gap-2" role="group" aria-label="Page mode">
            {THEME_PAGE_MODES.map((mode) => {
              const selected = theme.pageMode === mode.value
              return (
                <button
                  key={mode.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => update({ pageMode: mode.value })}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    selected
                      ? 'border-stone-900 bg-stone-900 text-white'
                      : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  {mode.label}
                </button>
              )
            })}
          </div>
        </EditorField>

        <EditorField
          label="Button style"
          htmlFor="theme-button"
          error={errors['theme.buttonStyle']}
        >
          <select
            id="theme-button"
            className={editorInputClass}
            value={theme.buttonStyle}
            onChange={(event) => update({ buttonStyle: event.target.value })}
          >
            {THEME_BUTTON_STYLES.map((style) => (
              <option key={style.value} value={style.value}>{style.label}</option>
            ))}
          </select>
        </EditorField>
      </div>
    </section>
  )
}
