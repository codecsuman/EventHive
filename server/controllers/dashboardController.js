import { Event } from '../models/Event.js'
import { Registration } from '../models/Registration.js'
import { startOfToday } from '../utils/dates.js'

export async function getDashboard(req, res, next) {
  try {
    const orgId = req.org._id
    const today = startOfToday()

    const [
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingEvents,
      pastEvents,
      recentRegistrations,
    ] = await Promise.all([
      Event.countDocuments({ org: orgId }),
      Event.countDocuments({ org: orgId, status: 'published', date: { $gte: today } }),
      Registration.countDocuments({ org: orgId }),
      Event.find({ org: orgId, date: { $gte: today } })
        .sort({ date: 1 })
        .limit(5)
        .select('name date status category mode venue banner'),
      Event.find({ org: orgId, date: { $lt: today } })
        .sort({ date: -1 })
        .limit(5)
        .select('name date status category mode venue banner'),
      Registration.find({ org: orgId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('event', 'name date'),
    ])

    return res.json({
      totalEvents,
      activeEvents,
      totalRegistrations,
      upcomingEvents,
      pastEvents,
      recentRegistrations: recentRegistrations.map((registration) => ({
        _id: registration._id,
        registrationId: registration.registrationId,
        ticketCategory: registration.ticketCategoryName || registration.ticketCategory,
        createdAt: registration.createdAt,
        eventName: registration.event?.name ?? 'Deleted event',
        event: registration.event
          ? {
              _id: registration.event._id,
              name: registration.event.name,
              date: registration.event.date,
            }
          : null,
      })),
    })
  } catch (error) {
    next(error)
  }
}
