export const THEME_TEMPLATES = ['classic']
export const THEME_FONTS = ['Inter', 'Poppins', 'Roboto', 'Montserrat', 'Lora', 'Playfair Display']
export const THEME_PAGE_MODES = ['light', 'dark']
export const THEME_BUTTON_STYLES = ['rounded', 'square', 'pill']

export const DEFAULT_THEME = {
  template: 'classic',
  primaryColor: '#2563EB',
  fontFamily: 'Inter',
  pageMode: 'light',
  buttonStyle: 'rounded',
}

export function normalizeTheme(theme = {}) {
  const source = theme?.toObject ? theme.toObject() : (theme ?? {})

  return {
    template: THEME_TEMPLATES.includes(source.template) ? source.template : DEFAULT_THEME.template,
    primaryColor: /^#[0-9A-Fa-f]{6}$/.test(source.primaryColor ?? '')
      ? source.primaryColor
      : DEFAULT_THEME.primaryColor,
    fontFamily: THEME_FONTS.includes(source.fontFamily)
      ? source.fontFamily
      : DEFAULT_THEME.fontFamily,
    pageMode: THEME_PAGE_MODES.includes(source.pageMode)
      ? source.pageMode
      : DEFAULT_THEME.pageMode,
    buttonStyle: THEME_BUTTON_STYLES.includes(source.buttonStyle)
      ? source.buttonStyle
      : DEFAULT_THEME.buttonStyle,
  }
}
