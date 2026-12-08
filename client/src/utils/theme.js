export const THEME_TEMPLATES = [
  { value: 'classic', label: 'Classic' },
]

export const THEME_FONTS = [
  'Inter',
  'Poppins',
  'Roboto',
  'Montserrat',
  'Lora',
  'Playfair Display',
]

export const THEME_PAGE_MODES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

export const THEME_BUTTON_STYLES = [
  { value: 'rounded', label: 'Rounded' },
  { value: 'square', label: 'Square' },
  { value: 'pill', label: 'Pill' },
]

export const DEFAULT_THEME = {
  template: 'classic',
  primaryColor: '#2563EB',
  fontFamily: 'Inter',
  pageMode: 'light',
  buttonStyle: 'rounded',
}

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

export function isValidHexColor(value) {
  return HEX_COLOR.test(String(value ?? ''))
}

export function normalizeTheme(theme = {}) {
  const source = theme && typeof theme === 'object' ? theme : {}

  return {
    template: THEME_TEMPLATES.some((item) => item.value === source.template)
      ? source.template
      : DEFAULT_THEME.template,
    primaryColor: isValidHexColor(source.primaryColor)
      ? source.primaryColor
      : DEFAULT_THEME.primaryColor,
    fontFamily: THEME_FONTS.includes(source.fontFamily)
      ? source.fontFamily
      : DEFAULT_THEME.fontFamily,
    pageMode: THEME_PAGE_MODES.some((item) => item.value === source.pageMode)
      ? source.pageMode
      : DEFAULT_THEME.pageMode,
    buttonStyle: THEME_BUTTON_STYLES.some((item) => item.value === source.buttonStyle)
      ? source.buttonStyle
      : DEFAULT_THEME.buttonStyle,
  }
}

function channel(value) {
  const normalized = value / 255
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4
}

export function readableTextColor(hexColor) {
  const value = isValidHexColor(hexColor) ? hexColor.slice(1) : DEFAULT_THEME.primaryColor.slice(1)
  const red = Number.parseInt(value.slice(0, 2), 16)
  const green = Number.parseInt(value.slice(2, 4), 16)
  const blue = Number.parseInt(value.slice(4, 6), 16)
  const luminance = 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue)

  return luminance > 0.179 ? '#111827' : '#ffffff'
}

export function buttonRadiusClass(style) {
  if (style === 'square') return 'rounded-none'
  if (style === 'pill') return 'rounded-full'
  return 'rounded-lg'
}

export function fontStack(fontFamily) {
  return `'${fontFamily}', ui-sans-serif, system-ui, sans-serif`
}

export function themeStyleObject(theme = {}) {
  const value = normalizeTheme(theme)
  const dark = value.pageMode === 'dark'

  return {
    '--primary': value.primaryColor,
    '--primary-contrast': readableTextColor(value.primaryColor),
    '--page-bg': dark ? '#0b1120' : '#ffffff',
    '--page-text': dark ? '#f8fafc' : '#1c1917',
    '--muted-bg': dark ? '#111827' : '#f5f5f4',
    '--card-bg': dark ? '#1e293b' : '#ffffff',
    '--border-color': dark ? '#334155' : '#e7e5e4',
    '--muted-text': dark ? '#cbd5e1' : '#57534e',
    '--soft-text': dark ? '#94a3b8' : '#78716c',
    fontFamily: fontStack(value.fontFamily),
  }
}

export function googleFontHref(fontFamily) {
  const family = encodeURIComponent(fontFamily).replace(/%20/g, '+')
  return `https://fonts.googleapis.com/css2?family=${family}:wght@400;500;600;700&display=swap`
}
