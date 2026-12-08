import { stripHtml } from './sanitizeText.js'

export const DEFAULT_CTA_TEXT = 'Register Now'

export const SECTION_TITLES = {
  about: 'About the Event',
  schedule: 'Event Schedule',
  speakers: 'Speakers & Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Us',
}

export function defaultPageContent(eventFields = {}) {
  return {
    heroHeading: stripHtml(eventFields.name ?? ''),
    heroSubheading: '',
    highlights: [],
    ctaText: DEFAULT_CTA_TEXT,
  }
}

export function defaultLandingSections(eventFields = {}) {
  const online = eventFields.mode === 'online'
  const meetingLink = stripHtml(eventFields.meetingLink ?? '')

  return [
    {
      type: 'about',
      title: SECTION_TITLES.about,
      content: { text: '' },
      visible: true,
      order: 0,
    },
    {
      type: 'venue',
      title: SECTION_TITLES.venue,
      content: {
        address: online ? 'Online event' : stripHtml(eventFields.venue ?? ''),
        mapLink: '',
        notes: online && meetingLink ? `Join online: ${meetingLink}` : '',
      },
      visible: true,
      order: 1,
    },
    {
      type: 'contact',
      title: SECTION_TITLES.contact,
      content: {
        email: stripHtml(eventFields.contact?.email ?? ''),
        phone: stripHtml(eventFields.contact?.phone ?? ''),
        note: '',
      },
      visible: true,
      order: 2,
    },
  ]
}

/**
 * Fill the landing-page defaults for older events without overwriting the
 * organization's own sections.
 */
export function ensureLandingPageDefaults(event) {
  let changed = false

  if (!event.pageContent) {
    event.pageContent = defaultPageContent(event)
    changed = true
  } else {
    const heroHeading = typeof event.pageContent.heroHeading === 'string'
      ? event.pageContent.heroHeading.trim()
      : ''
    if (!heroHeading) {
      event.pageContent.heroHeading = stripHtml(event.name ?? '')
      changed = true
    }

    if (typeof event.pageContent.heroSubheading !== 'string') {
      event.pageContent.heroSubheading = ''
      changed = true
    }

    if (!Array.isArray(event.pageContent.highlights)) {
      event.pageContent.highlights = []
      changed = true
    }

    if (typeof event.pageContent.ctaText !== 'string' || !event.pageContent.ctaText.trim()) {
      event.pageContent.ctaText = DEFAULT_CTA_TEXT
      changed = true
    }
  }

  if (!Array.isArray(event.sections)) {
    event.sections = []
    changed = true
  }

  return changed
}
