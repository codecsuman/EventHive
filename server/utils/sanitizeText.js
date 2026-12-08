const SCRIPT_STYLE_PATTERN = /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi
const COMMENT_PATTERN = /<!--[\s\S]*?-->/g
const TAG_PATTERN = /<\/?[a-z][^>]*>/gi

/**
 * Remove HTML tags from user-authored text. Script and style blocks are
 * removed with their contents because their inner text is never useful here.
 */
export function stripHtml(value) {
  if (typeof value !== 'string') return value

  return value
    .replace(SCRIPT_STYLE_PATTERN, '')
    .replace(COMMENT_PATTERN, '')
    .replace(TAG_PATTERN, '')
    .replace(/\0/g, '')
    .trim()
}
