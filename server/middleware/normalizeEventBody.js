function toObject(value) {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value

  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed
    } catch {
      return {}
    }
  }

  return {}
}

/**
 * Multipart forms send nested values as flat keys such as
 * "organizer.name". Build the nested objects Zod expects.
 */
export function normalizeEventBody(req, _res, next) {
  const body = req.body ?? {}
  const organizer = toObject(body.organizer)
  const contact = toObject(body.contact)

  req.body = {
    ...body,
    organizer: {
      name: organizer.name ?? body['organizer.name'] ?? '',
      email: organizer.email ?? body['organizer.email'] ?? '',
      phone: organizer.phone ?? body['organizer.phone'] ?? '',
    },
    contact: {
      email: contact.email ?? body['contact.email'] ?? '',
      phone: contact.phone ?? body['contact.phone'] ?? '',
    },
  }

  next()
}
