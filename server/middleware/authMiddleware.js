import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { Organization } from '../models/Organization.js'

export async function protect(req, res, next) {
  const header = req.headers.authorization

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Not authorized. Please log in.' })
  }

  const token = header.slice(7).trim()
  if (!token) {
    return res.status(401).json({ error: 'Not authorized. Please log in.' })
  }

  let payload
  try {
    payload = jwt.verify(token, env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' })
  }

  if (!payload?.sub || typeof payload.sub !== 'string') {
    return res.status(401).json({ error: 'Your session is invalid or has expired. Please log in again.' })
  }

  try {
    const org = await Organization.findById(payload.sub)

    if (!org || !org.isActive) {
      return res.status(401).json({ error: 'This account is not available. Please contact support.' })
    }

    req.org = org
    next()
  } catch (error) {
    next(error)
  }
}
