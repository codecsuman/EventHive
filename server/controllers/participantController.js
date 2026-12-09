import mongoose from 'mongoose'
import { Registration } from '../models/Registration.js'
import { getRegistrationState } from '../utils/registrationState.js'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MAX_PAGE_SIZE = 100

function requestError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parseDate(value, endOfDay = false) {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value.trim())) return null

  const [year, month, day] = value.trim().split('-').map(Number)
  const date = new Date(Date.UTC(
    year,
    month - 1,
    day,
    endOfDay ? 23 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 59 : 0,
    endOfDay ? 999 : 0,
  ))

  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null
  }

  return date
}

function participantFilter(event, query) {
  const filter = { event: event._id, org: event.org }

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : ''
  if (search) {
    const pattern = new RegExp(escapeRegExp(search), 'i')
    filter.$or = [
      { fullName: pattern },
      { email: pattern },
      { phone: pattern },
    ]
  }

  const ticketCategoryId = typeof query.ticketCategoryId === 'string'
    ? query.ticketCategoryId.trim()
    : ''
  if (ticketCategoryId) {
    if (!mongoose.isValidObjectId(ticketCategoryId)) {
      throw requestError(400, 'Choose a valid ticket category.')
    }
    filter.ticketCategoryId = new mongoose.Types.ObjectId(ticketCategoryId)
  }

  const from = typeof query.from === 'string' && query.from.trim() ? query.from.trim() : ''
  const to = typeof query.to === 'string' && query.to.trim() ? query.to.trim() : ''

  if (from || to) {
    const createdAt = {}
    if (from) {
      const date = parseDate(from)
      if (!date) throw requestError(400, 'Choose a valid start date.')
      createdAt.$gte = date
    }
    if (to) {
      const date = parseDate(to, true)
      if (!date) throw requestError(400, 'Choose a valid end date.')
      createdAt.$lte = date
    }
    if (createdAt.$gte && createdAt.$lte && createdAt.$gte > createdAt.$lte) {
      throw requestError(400, 'The start date must be before the end date.')
    }
    filter.createdAt = createdAt
  }

  return filter
}

function participantPayload(registration) {
  return {
    _id: registration._id,
    registrationId: registration.registrationId,
    fullName: registration.fullName,
    email: registration.email,
    phone: registration.phone,
    ticketCategoryId: registration.ticketCategoryId,
    ticketCategoryName: registration.ticketCategoryName,
    answers: registration.answers ?? {},
    fieldSnapshot: registration.fieldSnapshot ?? [],
    emailStatus: registration.emailStatus,
    createdAt: registration.createdAt,
  }
}

function csvValue(value) {
  let text = value
  if (text === undefined || text === null) text = ''
  else if (Array.isArray(text)) text = text.join('; ')
  else if (typeof text === 'object') text = JSON.stringify(text)
  else text = String(text)

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function answerFields(event, registrations) {
  const seenKeys = new Set(['full_name', 'email', 'phone'])
  const fields = []

  for (const field of [...(event.formFields ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    if (seenKeys.has(field.key)) continue
    seenKeys.add(field.key)
    fields.push({ key: field.key, label: field.label })
  }

  // Older registrations keep a snapshot of fields that may since have been removed.
  for (const registration of registrations) {
    for (const field of registration.fieldSnapshot ?? []) {
      if (seenKeys.has(field.key)) continue
      seenKeys.add(field.key)
      fields.push({ key: field.key, label: field.label || field.key })
    }
  }

  return fields
}

export async function listEventParticipants(req, res, next) {
  try {
    const event = req.event
    const filter = participantFilter(event, req.query)
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
    )

    const [participants, total] = await Promise.all([
      Registration.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Registration.countDocuments(filter),
    ])

    res.set('Cache-Control', 'no-store')
    return res.json({
      participants: participants.map(participantPayload),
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

export async function getEventStats(req, res, next) {
  try {
    const event = req.event
    const baseFilter = { event: event._id, org: event.org }

    const [totalRegistrations, grouped] = await Promise.all([
      Registration.countDocuments(baseFilter),
      Registration.aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: {
              id: '$ticketCategoryId',
              name: '$ticketCategoryName',
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ])

    const countsById = new Map(
      grouped.map((row) => [String(row._id.id), {
        count: row.count,
        name: row._id.name,
      }]),
    )

    const categories = (event.ticketCategories ?? []).map((category) => {
      const id = category._id.toString()
      const counted = countsById.get(id)
      countsById.delete(id)
      const sold = counted?.count ?? 0
      const quantity = Number(category.quantity) || 0

      return {
        id,
        name: category.name,
        description: category.description ?? '',
        quantity,
        sold,
        remaining: Math.max(0, quantity - sold),
        isActive: category.isActive !== false,
      }
    })

    // Keep registrations whose category was removed visible in the totals.
    for (const [id, counted] of countsById) {
      categories.push({
        id,
        name: counted.name || 'Removed category',
        description: 'This ticket category is no longer offered.',
        quantity: counted.count,
        sold: counted.count,
        remaining: 0,
        isActive: false,
      })
    }

    const activeCategories = categories.filter((category) => category.isActive)
    const totalSeats = activeCategories.reduce((sum, category) => sum + category.quantity, 0)
    const categoryRemaining = activeCategories.reduce((sum, category) => sum + category.remaining, 0)
    const maxRegistrations = Number(event.maxRegistrations)
    const eventWideRemaining = Number.isFinite(maxRegistrations) && maxRegistrations > 0
      ? Math.max(0, maxRegistrations - totalRegistrations)
      : categoryRemaining
    const seatsRemaining = Math.max(0, Math.min(categoryRemaining, eventWideRemaining))
    const registrationState = getRegistrationState(event, totalRegistrations)

    res.set('Cache-Control', 'no-store')
    return res.json({
      totalRegistrations,
      totalSeats,
      seatsRemaining,
      maxRegistrations: Number.isFinite(maxRegistrations) && maxRegistrations > 0
        ? maxRegistrations
        : null,
      state: registrationState.state,
      registrationStart: registrationState.registrationStart,
      registrationEnd: registrationState.registrationEnd,
      categories,
    })
  } catch (error) {
    next(error)
  }
}

export async function exportEventParticipants(req, res, next) {
  try {
    const event = req.event
    const filter = participantFilter(event, req.query)
    const registrations = await Registration.find(filter).sort({ createdAt: 1 }).lean()
    const extraFields = answerFields(event, registrations)

    const header = [
      'Registration ID',
      'Full name',
      'Email',
      'Phone',
      'Ticket category',
      'Registered at (UTC)',
      'Email status',
      ...extraFields.map((field) => field.label),
    ]

    const rows = registrations.map((registration) => [
      registration.registrationId,
      registration.fullName,
      registration.email,
      registration.phone,
      registration.ticketCategoryName || registration.ticketCategory,
      registration.createdAt instanceof Date
        ? registration.createdAt.toISOString()
        : new Date(registration.createdAt).toISOString(),
      registration.emailStatus,
      ...extraFields.map((field) => registration.answers?.[field.key] ?? ''),
    ])

    const csv = [header, ...rows]
      .map((row) => row.map(csvValue).join(','))
      .join('\r\n')

    const safeSlug = String(event.slug || event.name || 'event')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      || 'event'

    res.set('Cache-Control', 'no-store')
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeSlug}-participants.csv"`,
    )
    return res.send(`\uFEFF${csv}`)
  } catch (error) {
    next(error)
  }
}
