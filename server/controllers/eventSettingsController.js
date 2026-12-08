import { Registration } from '../models/Registration.js'
import { dateKey } from '../utils/dates.js'
import { ensureEventDefaults } from '../utils/eventDefaults.js'
import { safeFieldKey } from '../validators/registration.js'

const OPTION_TYPES = new Set(['dropdown', 'radio', 'checkbox'])

function validationError(res, errors) {
  return res.status(422).json({
    error: 'Please fix the highlighted fields.',
    errors,
  })
}

function ticketsPayload(event) {
  return {
    registrationStart: event.registrationStart ?? null,
    registrationEnd: event.registrationEnd ?? null,
    maxRegistrations: event.maxRegistrations ?? null,
    ticketCategories: event.ticketCategories,
    eventDate: event.date,
  }
}

function slugifyKey(label) {
  const base = label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50)

  return base || 'field'
}

function uniqueKey(base, usedKeys) {
  let key = base
  let suffix = 2

  while (usedKeys.has(key)) {
    key = `${base}_${suffix}`
    suffix += 1
  }

  return key
}

export async function getEventTickets(req, res, next) {
  try {
    const event = req.event
    if (ensureEventDefaults(event)) await event.save()
    return res.json(ticketsPayload(event))
  } catch (error) {
    next(error)
  }
}

export async function updateEventTickets(req, res, next) {
  try {
    const event = req.event
    ensureEventDefaults(event)

    const { registrationStart, registrationEnd, maxRegistrations, ticketCategories } = req.body

    if (registrationStart && registrationEnd && registrationEnd <= registrationStart) {
      return validationError(res, {
        registrationEnd: 'Registration end must be after registration start.',
      })
    }

    if (registrationEnd && dateKey(registrationEnd) > dateKey(event.date)) {
      return validationError(res, {
        registrationEnd: 'Registration cannot end after the event date.',
      })
    }

    const seenNames = new Map()
    for (let index = 0; index < ticketCategories.length; index += 1) {
      const normalized = ticketCategories[index].name.toLowerCase()
      if (seenNames.has(normalized)) {
        return validationError(res, {
          [`ticketCategories.${index}.name`]: `Ticket category names must be unique. "${ticketCategories[index].name}" is already used.`,
        })
      }
      seenNames.set(normalized, index)
    }

    const existingById = new Map(
      event.ticketCategories.map((category) => [category._id.toString(), category]),
    )

    const incomingExistingIds = new Set()
    for (const category of ticketCategories) {
      if (category._id && existingById.has(category._id)) {
        incomingExistingIds.add(category._id)
      }
    }

    for (const existing of event.ticketCategories) {
      if (existing.sold > 0 && !incomingExistingIds.has(existing._id.toString())) {
        return validationError(res, {
          ticketCategories: `"${existing.name}" already has ${existing.sold} sold ticket(s) and cannot be deleted. Set it inactive instead.`,
        })
      }
    }

    const nextCategories = []
    for (let index = 0; index < ticketCategories.length; index += 1) {
      const input = ticketCategories[index]
      const existing = input._id ? existingById.get(input._id) : null
      const sold = existing?.sold ?? 0

      if (input.quantity < sold) {
        return validationError(res, {
          [`ticketCategories.${index}.quantity`]: `Quantity cannot be below the ${sold} ticket(s) already sold for "${input.name}".`,
        })
      }

      nextCategories.push({
        _id: existing?._id,
        name: input.name,
        description: input.description ?? '',
        quantity: input.quantity,
        sold,
        isActive: input.isActive,
      })
    }

    const registrationCount = await Registration.countDocuments({
      event: event._id,
      org: req.org._id,
    })

    if (maxRegistrations != null && maxRegistrations < registrationCount) {
      return validationError(res, {
        maxRegistrations: `Max registrations cannot be below the ${registrationCount} registration(s) already recorded.`,
      })
    }

    event.registrationStart = registrationStart ?? undefined
    event.registrationEnd = registrationEnd ?? undefined
    event.maxRegistrations = maxRegistrations ?? undefined
    event.ticketCategories = nextCategories
    await event.save()

    return res.json(ticketsPayload(event))
  } catch (error) {
    next(error)
  }
}

export async function getEventForm(req, res, next) {
  try {
    const event = req.event
    if (ensureEventDefaults(event)) await event.save()
    return res.json({ formFields: event.formFields })
  } catch (error) {
    next(error)
  }
}

export async function updateEventForm(req, res, next) {
  try {
    const event = req.event
    ensureEventDefaults(event)

    const incoming = req.body.formFields
    const registrationCount = await Registration.countDocuments({
      event: event._id,
      org: req.org._id,
    })

    const existingFields = event.formFields.map((field) => field.toObject())
    const existingById = new Map(existingFields.map((field) => [field._id.toString(), field]))
    const existingByKey = new Map(existingFields.map((field) => [field.key, field]))
    const usedKeys = new Set()
    const nextFields = []

    for (let index = 0; index < incoming.length; index += 1) {
      const input = incoming[index]
      const inputKey = input.key ? input.key.trim().toLowerCase() : ''
      const existing = (input._id && existingById.get(input._id))
        || (inputKey && existingByKey.get(inputKey))
        || null

      let key
      if (inputKey) key = inputKey
      else if (existing) key = existing.key
      else key = uniqueKey(slugifyKey(input.label), usedKeys)

      if (!safeFieldKey(key)) {
        return validationError(res, {
          [`formFields.${index}.key`]: 'Choose a non-reserved key containing lowercase letters, numbers and underscores.',
        })
      }

      if (usedKeys.has(key)) {
        return validationError(res, {
          [`formFields.${index}.key`]: `Duplicate field key "${key}". Keys must be unique.`,
        })
      }
      usedKeys.add(key)

      if (existing && registrationCount > 0 && (existing.key !== key || existing.type !== input.type)) {
        return validationError(res, {
          [`formFields.${index}.key`]: `"${existing.label}" cannot change its key or type after registrations exist.`,
        })
      }

      const rawOptions = input.options ?? []
      let options = []

      if (OPTION_TYPES.has(input.type)) {
        options = rawOptions.map((option) => String(option).trim())

        if (options.some((option) => !option)) {
          return validationError(res, {
            [`formFields.${index}.options`]: 'Options cannot be empty.',
          })
        }

        if (options.length < 2) {
          return validationError(res, {
            [`formFields.${index}.options`]: `"${input.label}" needs at least 2 options.`,
          })
        }

        if (options.length > 20) {
          return validationError(res, {
            [`formFields.${index}.options`]: `"${input.label}" can have at most 20 options.`,
          })
        }

        const seenOptions = new Set()
        for (const option of options) {
          const normalized = option.toLowerCase()
          if (seenOptions.has(normalized)) {
            return validationError(res, {
              [`formFields.${index}.options`]: `"${input.label}" has duplicate option "${option}".`,
            })
          }
          seenOptions.add(normalized)
        }
      } else if (rawOptions.length > 0) {
        return validationError(res, {
          [`formFields.${index}.options`]: 'Options are only allowed for dropdown, radio and checkbox fields.',
        })
      }

      nextFields.push({
        _id: existing?._id,
        label: input.label,
        key,
        type: input.type,
        required: input.required,
        placeholder: input.placeholder ?? '',
        options,
        order: index,
        isDefault: existing?.isDefault ?? false,
      })
    }

    const emailField = nextFields.find((field) => field.key === 'email')
    if (!emailField || !emailField.isDefault) {
      return validationError(res, { formFields: 'The default Email field cannot be deleted.' })
    }
    if (!emailField.required) {
      return validationError(res, { formFields: 'The Email field must stay required.' })
    }

    const fullNameField = nextFields.find((field) => field.key === 'full_name')
    if (!fullNameField || !fullNameField.isDefault) {
      return validationError(res, { formFields: 'The default Full Name field cannot be deleted.' })
    }
    if (!fullNameField.required) {
      return validationError(res, { formFields: 'The Full Name field must stay required.' })
    }

    event.formFields = nextFields
    await event.save()

    return res.json({ formFields: event.formFields })
  } catch (error) {
    next(error)
  }
}
