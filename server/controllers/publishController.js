import { startOfToday } from '../utils/dates.js'
import { withPublicUrl } from '../utils/publicUrl.js'
import { generateUniqueSlug } from '../utils/slug.js'

const MAX_SLUG_ATTEMPTS = 5

function missingPublishItems(event) {
  const missing = []
  const eventDate = event.date ? new Date(event.date) : null
  const today = startOfToday()

  if (!eventDate || Number.isNaN(eventDate.getTime()) || eventDate < today) {
    missing.push('Event date must be today or in the future.')
  }

  const hasActiveTicket = (event.ticketCategories ?? []).some(
    (category) => category.isActive !== false,
  )
  if (!hasActiveTicket) {
    missing.push('Add at least one active ticket category.')
  }

  const formKeys = new Set((event.formFields ?? []).map((field) => field.key))
  if (!formKeys.has('full_name') || !formKeys.has('email')) {
    missing.push('The registration form needs the Full Name and Email fields.')
  }

  const aboutText = (event.sections ?? [])
    .find((section) => section.type === 'about')
    ?.content?.text
    ?.trim()
  if (!aboutText) {
    missing.push('Add some text to the About section.')
  }

  return missing
}

async function saveFirstPublish(event) {
  event.status = 'published'

  if (event.slug) {
    await event.save()
    return
  }

  let lastError = null
  for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt += 1) {
    event.slug = await generateUniqueSlug(event.name, event._id)

    try {
      await event.save()
      return
    } catch (error) {
      if (error?.code !== 11000) throw error
      lastError = error
      event.slug = undefined
    }
  }

  const error = new Error('Could not create a unique public link. Please try again.')
  error.status = 500
  error.cause = lastError
  throw error
}

export async function publishEvent(req, res, next) {
  try {
    const event = req.event

    if (event.status !== 'draft') {
      return res.status(400).json({ error: 'Only draft events can be published.' })
    }

    const missing = missingPublishItems(event)
    if (missing.length > 0) {
      return res.status(400).json({
        error: 'Event is not ready to publish.',
        missing,
      })
    }

    await saveFirstPublish(event)
    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function unpublishEvent(req, res, next) {
  try {
    const event = req.event

    if (event.status !== 'published' && event.status !== 'closed') {
      return res.status(400).json({ error: 'Only published or closed events can be unpublished.' })
    }

    event.status = 'draft'
    await event.save()
    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function closeEvent(req, res, next) {
  try {
    const event = req.event

    if (event.status !== 'published') {
      return res.status(400).json({ error: 'Only published events can close registrations.' })
    }

    event.status = 'closed'
    await event.save()
    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function reopenEvent(req, res, next) {
  try {
    const event = req.event

    if (event.status !== 'closed') {
      return res.status(400).json({ error: 'Only closed events can reopen registrations.' })
    }

    event.status = 'published'
    await event.save()
    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}
