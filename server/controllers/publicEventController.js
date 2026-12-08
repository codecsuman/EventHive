import { Event } from '../models/Event.js'
import { Registration } from '../models/Registration.js'
import { getRegistrationState } from '../utils/registrationState.js'
import { normalizeTheme } from '../utils/themeDefaults.js'

function publicPageContent(pageContent = {}) {
  return {
    heroHeading: pageContent.heroHeading ?? '',
    heroSubheading: pageContent.heroSubheading ?? '',
    highlights: Array.isArray(pageContent.highlights) ? pageContent.highlights : [],
    ctaText: pageContent.ctaText ?? 'Register Now',
  }
}

function publicSections(sections = []) {
  return sections
    .filter((section) => section && section.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((section) => ({
      type: section.type,
      title: section.title,
      content: section.content ?? {},
      visible: true,
      order: section.order ?? 0,
    }))
}

function publicFormFields(formFields = []) {
  return formFields
    .slice()
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((field) => ({
      label: field.label,
      key: field.key,
      type: field.type,
      required: Boolean(field.required),
      placeholder: field.placeholder ?? '',
      options: Array.isArray(field.options) ? field.options : [],
      order: field.order ?? 0,
      isDefault: Boolean(field.isDefault),
    }))
}

function publicTicketCategories(event, availability) {
  const remainingById = new Map(
    availability.map((category) => [category.id, category]),
  )

  return (event.ticketCategories ?? [])
    .filter((category) => category.isActive !== false)
    .map((category) => {
      const id = category._id.toString()
      const seatState = remainingById.get(id)

      return {
        id,
        name: category.name,
        description: category.description ?? '',
        remaining: seatState?.remaining ?? 0,
        available: Boolean(seatState?.available),
      }
    })
}

export async function getPublicEvent(req, res, next) {
  try {
    res.set('Cache-Control', 'no-store')

    const slug = String(req.params.slug ?? '').trim()
    if (!slug) return res.status(404).json({ error: 'Event not found' })

    const event = await Event.findOne({
      slug,
      status: { $in: ['published', 'closed'] },
    }).populate('org', 'name logo')

    if (!event) return res.status(404).json({ error: 'Event not found' })

    const totalRegistrations = await Registration.countDocuments({ event: event._id })
    const state = getRegistrationState(event, totalRegistrations)

    return res.json({
      name: event.name,
      slug: event.slug,
      description: event.description,
      category: event.category,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      mode: event.mode,
      venue: event.venue ?? '',
      meetingLink: event.meetingLink ?? '',
      organizer: {
        name: event.organizer?.name ?? '',
      },
      contact: {
        email: event.contact?.email ?? '',
        phone: event.contact?.phone ?? '',
      },
      banner: event.banner ?? '',
      logo: event.logo ?? '',
      pageContent: publicPageContent(event.pageContent),
      sections: publicSections(event.sections),
      theme: normalizeTheme(event.theme),
      org: {
        name: event.org?.name ?? '',
        logo: event.org?.logo ?? '',
      },
      ticketCategories: publicTicketCategories(event, state.categories),
      formFields: publicFormFields(event.formFields),
      registration: {
        state: state.state,
        remainingSeats: state.remainingSeats,
        registrationStart: state.registrationStart,
        registrationEnd: state.registrationEnd,
      },
    })
  } catch (error) {
    next(error)
  }
}
