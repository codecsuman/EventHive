import { makeLocalId } from './localId.js'
import { normalizeTheme } from './theme.js'

export const MAX_PAGE_SECTIONS = 7
export const MAX_HIGHLIGHTS = 6
export const MAX_SCHEDULE_ITEMS = 30
export const MAX_SPEAKERS = 30
export const MAX_SPONSORS = 30
export const MAX_FAQS = 20

export const PAGE_SECTION_TYPES = [
  { value: 'about', label: 'About', defaultTitle: 'About the Event' },
  { value: 'schedule', label: 'Schedule', defaultTitle: 'Event Schedule' },
  { value: 'speakers', label: 'Speakers', defaultTitle: 'Speakers & Guests' },
  { value: 'sponsors', label: 'Sponsors', defaultTitle: 'Sponsors' },
  { value: 'venue', label: 'Venue', defaultTitle: 'Venue Details' },
  { value: 'faqs', label: 'FAQs', defaultTitle: 'FAQs' },
  { value: 'contact', label: 'Contact', defaultTitle: 'Contact Us' },
]

export const SECTION_TYPE_MAP = Object.fromEntries(
  PAGE_SECTION_TYPES.map((item) => [item.value, item]),
)

export function sectionTypeLabel(type) {
  return SECTION_TYPE_MAP[type]?.label ?? type
}

export function sectionDefaultTitle(type) {
  return SECTION_TYPE_MAP[type]?.defaultTitle ?? ''
}

export function defaultPageContent(event = {}) {
  return {
    heroHeading: event.name ?? '',
    heroSubheading: '',
    highlights: [],
    ctaText: 'Register Now',
  }
}

export function normalizeSectionContent(type, content = {}) {
  const value = content && typeof content === 'object' ? content : {}

  if (type === 'about') {
    return { text: value.text ?? '' }
  }

  if (type === 'schedule') {
    return {
      items: Array.isArray(value.items)
        ? value.items.map((item) => ({
          time: item?.time ?? '',
          title: item?.title ?? '',
          description: item?.description ?? '',
        }))
        : [],
    }
  }

  if (type === 'speakers') {
    return {
      items: Array.isArray(value.items)
        ? value.items.map((item) => ({
          name: item?.name ?? '',
          role: item?.role ?? '',
          bio: item?.bio ?? '',
          photo: item?.photo ?? '',
        }))
        : [],
    }
  }

  if (type === 'sponsors') {
    return {
      items: Array.isArray(value.items)
        ? value.items.map((item) => ({
          name: item?.name ?? '',
          logo: item?.logo ?? '',
          link: item?.link ?? '',
        }))
        : [],
    }
  }

  if (type === 'venue') {
    return {
      address: value.address ?? '',
      mapLink: value.mapLink ?? '',
      notes: value.notes ?? '',
    }
  }

  if (type === 'faqs') {
    return {
      items: Array.isArray(value.items)
        ? value.items.map((item) => ({
          question: item?.question ?? '',
          answer: item?.answer ?? '',
        }))
        : [],
    }
  }

  if (type === 'contact') {
    return {
      email: value.email ?? '',
      phone: value.phone ?? '',
      note: value.note ?? '',
    }
  }

  return value
}

export function createDefaultSectionContent(type, event = {}) {
  if (type === 'venue') {
    const online = event.mode === 'online'
    return {
      address: online ? 'Online event' : (event.venue ?? ''),
      mapLink: '',
      notes: online && event.meetingLink ? `Join online: ${event.meetingLink}` : '',
    }
  }

  if (type === 'contact') {
    return {
      email: event.contact?.email ?? '',
      phone: event.contact?.phone ?? '',
      note: '',
    }
  }

  return normalizeSectionContent(type, {})
}

export function normalizeSectionOrder(sections) {
  return sections.map((section, index) => ({ ...section, order: index }))
}

export function sortAndNormalizeSections(sections) {
  return normalizeSectionOrder(
    [...(Array.isArray(sections) ? sections : [])].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0),
    ),
  )
}

export function createSection(type, event = {}, order = 0) {
  return {
    tempId: makeLocalId('section'),
    type,
    title: sectionDefaultTitle(type),
    content: createDefaultSectionContent(type, event),
    visible: true,
    order,
  }
}

export function normalizePageData(data = {}, event = {}) {
  const content = data.pageContent && typeof data.pageContent === 'object'
    ? data.pageContent
    : {}

  const sections = sortAndNormalizeSections(data.sections).map((section) => ({
    ...section,
    tempId: section._id ? String(section._id) : makeLocalId('section'),
    title: section.title || sectionDefaultTitle(section.type),
    content: normalizeSectionContent(section.type, section.content),
    visible: section.visible !== false,
  }))

  return {
    pageContent: {
      heroHeading: content.heroHeading || event.name || '',
      heroSubheading: content.heroSubheading ?? '',
      highlights: Array.isArray(content.highlights) ? content.highlights : [],
      ctaText: content.ctaText || 'Register Now',
    },
    sections,
    theme: normalizeTheme(data.theme ?? event.theme),
  }
}

export function serializePageData(pageContent, sections, theme) {
  return {
    pageContent: {
      heroHeading: pageContent.heroHeading ?? '',
      heroSubheading: pageContent.heroSubheading ?? '',
      highlights: (pageContent.highlights ?? [])
        .map((highlight) => highlight.trim())
        .filter(Boolean)
        .slice(0, MAX_HIGHLIGHTS),
      ctaText: pageContent.ctaText ?? '',
    },
    sections: sections.map((section) => ({
      ...(section._id ? { _id: section._id } : {}),
      type: section.type,
      title: section.title.trim(),
      content: section.content,
      visible: Boolean(section.visible),
    })),
    theme: normalizeTheme(theme),
  }
}
