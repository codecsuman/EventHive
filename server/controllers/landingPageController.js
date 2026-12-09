import { DEFAULT_CTA_TEXT, SECTION_TITLES, ensureLandingPageDefaults } from '../utils/landingPageDefaults.js'
import { normalizeTheme } from '../utils/themeDefaults.js'

function validationError(res, errors) {
  return res.status(422).json({
    error: 'Please fix the highlighted fields.',
    errors,
  })
}

export async function getEventPage(req, res, next) {
  try {
    const event = req.event

    if (ensureLandingPageDefaults(event)) {
      await event.save()
    }

    return res.json({
      pageContent: event.pageContent,
      sections: event.sections,
      theme: normalizeTheme(event.theme),
    })
  } catch (error) {
    next(error)
  }
}

export async function updateEventPage(req, res, next) {
  try {
    const event = req.event
    const { pageContent, sections, theme } = req.body

    const usedTypes = new Set()
    for (const section of sections) {
      if (usedTypes.has(section.type)) {
        return validationError(res, {
          sections: `The "${SECTION_TITLES[section.type]}" section can only appear once.`,
        })
      }
      usedTypes.add(section.type)
    }

    const existingById = new Map(
      (event.sections ?? []).map((section) => [section._id.toString(), section]),
    )
    const reusedIds = new Set()

    event.pageContent = {
      heroHeading: pageContent.heroHeading || event.name,
      heroSubheading: pageContent.heroSubheading,
      highlights: pageContent.highlights.filter((highlight) => highlight.trim() !== ''),
      ctaText: pageContent.ctaText || DEFAULT_CTA_TEXT,
    }

    event.sections = sections.map((section, index) => {
      const incomingId = section._id && !reusedIds.has(section._id)
        ? existingById.get(section._id)
        : null
      if (incomingId) reusedIds.add(section._id)

      return {
        ...(incomingId ? { _id: incomingId._id } : {}),
        type: section.type,
        title: section.title || SECTION_TITLES[section.type],
        content: section.content,
        visible: section.visible,
        order: index,
      }
    })

    if (theme) {
      event.theme = normalizeTheme(theme)
    }

    await event.save()

    return res.json({
      pageContent: event.pageContent,
      sections: event.sections,
      theme: normalizeTheme(event.theme),
    })
  } catch (error) {
    next(error)
  }
}
