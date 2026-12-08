function toDate(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function startOfUtcDay(value) {
  const date = toDate(value)
  if (!date) return null
  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    0,
    0,
    0,
    0,
  ))
}

function endOfUtcDay(value) {
  const date = toDate(value)
  if (!date) return null
  return new Date(Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
    23,
    59,
    59,
    999,
  ))
}

/**
 * One source of truth for registration availability.
 *
 * Dates entered by organizers are date-only values, so start dates begin at
 * 00:00 UTC and end dates finish at 23:59:59.999 UTC. If no end date is set,
 * registration ends at the end of the event date.
 */
export function getRegistrationState(event, totalRegistrations = 0, now = new Date()) {
  const currentTime = toDate(now) ?? new Date()
  const registrationStart = toDate(event?.registrationStart)
  const registrationEnd = toDate(event?.registrationEnd) ?? toDate(event?.date)
  const startsAt = startOfUtcDay(registrationStart)
  const endsAt = endOfUtcDay(registrationEnd)

  const categories = Array.isArray(event?.ticketCategories)
    ? event.ticketCategories
    : []

  const activeCategories = categories.filter((category) => category?.isActive !== false)
  const categorySeats = activeCategories.reduce((sum, category) => {
    const remaining = Math.max(0, (Number(category.quantity) || 0) - (Number(category.sold) || 0))
    return sum + remaining
  }, 0)

  const maxRegistrations = Number(event?.maxRegistrations)
  const eventWideRemaining = Number.isFinite(maxRegistrations) && maxRegistrations > 0
    ? Math.max(0, maxRegistrations - (Number(totalRegistrations) || 0))
    : categorySeats

  const remainingSeats = Math.max(
    0,
    Math.min(categorySeats, eventWideRemaining),
  )

  const categoryAvailability = categories.map((category) => {
    const remaining = Math.max(
      0,
      (Number(category.quantity) || 0) - (Number(category.sold) || 0),
    )
    return {
      id: category._id ? category._id.toString() : '',
      remaining,
      available: category.isActive !== false && remaining > 0,
    }
  })

  let state = 'open'
  if (event?.status === 'closed') {
    state = 'closed'
  } else if (startsAt && currentTime < startsAt) {
    state = 'not_started'
  } else if (endsAt && currentTime > endsAt) {
    state = 'ended'
  } else if (remainingSeats <= 0) {
    state = 'sold_out'
  }

  return {
    state,
    remainingSeats,
    categories: categoryAvailability,
    registrationStart: registrationStart ? registrationStart.toISOString() : null,
    registrationEnd: registrationEnd ? registrationEnd.toISOString() : null,
  }
}
