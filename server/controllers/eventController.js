import mongoose from 'mongoose'
import { Event, EVENT_STATUSES } from '../models/Event.js'
import { Registration } from '../models/Registration.js'
import { uploadBufferToCloudinary } from '../utils/cloudinary.js'
import {
  defaultFormFields,
  defaultTicketCategories,
  ensureEventDefaults,
} from '../utils/eventDefaults.js'
import {
  defaultLandingSections,
  defaultPageContent,
} from '../utils/landingPageDefaults.js'
import { withPublicUrl } from '../utils/publicUrl.js'

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function eventFields(body) {
  return {
    name: body.name,
    description: body.description,
    category: body.category,
    date: body.date,
    startTime: body.startTime,
    endTime: body.endTime,
    mode: body.mode,
    venue: body.venue ?? '',
    meetingLink: body.meetingLink ?? '',
    organizer: body.organizer,
    contact: body.contact,
  }
}

function requestFiles(req) {
  return {
    banner: req.files?.banner?.[0] ?? null,
    logo: req.files?.logo?.[0] ?? null,
  }
}

async function uploadEventImages(req) {
  const { banner, logo } = requestFiles(req)
  const uploaded = { banner: '', logo: '' }
  const uploads = []

  if (banner) {
    uploads.push(
      uploadBufferToCloudinary(banner.buffer, 'eventhive/events/banners').then((result) => {
        uploaded.banner = result.secure_url
      }),
    )
  }

  if (logo) {
    uploads.push(
      uploadBufferToCloudinary(logo.buffer, 'eventhive/events/logos').then((result) => {
        uploaded.logo = result.secure_url
      }),
    )
  }

  try {
    await Promise.all(uploads)
    return uploaded
  } catch (error) {
    console.error('Cloudinary event image upload failed:', error.message)
    const uploadError = new Error('Image upload failed. Check the Cloudinary settings or save without images.')
    uploadError.status = 502
    throw uploadError
  }
}

function uploadFailureResponse(res) {
  return res.status(502).json({
    error: 'Image upload failed. Check the Cloudinary settings or save without images.',
    errors: {
      banner: 'Banner upload failed. Try again or save without a banner.',
      logo: 'Logo upload failed. Try again or save without a logo.',
    },
  })
}

export async function createEvent(req, res, next) {
  try {
    let images
    try {
      images = await uploadEventImages(req)
    } catch {
      return uploadFailureResponse(res)
    }

    const fields = eventFields(req.body)
    const event = await Event.create({
      ...fields,
      org: req.org._id,
      banner: images.banner,
      logo: images.logo,
      status: 'draft',
      ticketCategories: defaultTicketCategories(),
      formFields: defaultFormFields(),
      pageContent: defaultPageContent(fields),
      sections: defaultLandingSections(fields),
    })

    return res.status(201).json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function listEvents(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const filter = { org: req.org._id }

    const status = typeof req.query.status === 'string' ? req.query.status.trim() : ''
    if (status) {
      if (!EVENT_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status filter.' })
      }
      filter.status = status
    }

    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    if (search) {
      filter.name = { $regex: escapeRegExp(search), $options: 'i' }
    }

    const [events, total] = await Promise.all([
      Event.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Event.countDocuments(filter),
    ])

    return res.json({
      events: events.map(withPublicUrl),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function getEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const event = await Event.findOne({ _id: req.params.id, org: req.org._id })
    if (!event) return res.status(404).json({ error: 'Event not found' })

    if (ensureEventDefaults(event)) await event.save()

    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function updateEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const event = await Event.findOne({ _id: req.params.id, org: req.org._id })
    if (!event) return res.status(404).json({ error: 'Event not found' })

    let images
    try {
      images = await uploadEventImages(req)
    } catch {
      return uploadFailureResponse(res)
    }

    event.set(eventFields(req.body))
    if (images.banner) event.banner = images.banner
    if (images.logo) event.logo = images.logo

    await event.save()
    return res.json({ event: withPublicUrl(event) })
  } catch (error) {
    next(error)
  }
}

export async function deleteEvent(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Event not found' })
    }

    const event = await Event.findOneAndDelete({ _id: req.params.id, org: req.org._id })
    if (!event) return res.status(404).json({ error: 'Event not found' })

    await Registration.deleteMany({ event: event._id })
    return res.json({ message: 'Event deleted.' })
  } catch (error) {
    next(error)
  }
}
