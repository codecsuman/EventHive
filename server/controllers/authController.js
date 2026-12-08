import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { Organization } from '../models/Organization.js'
import { uploadBufferToCloudinary } from '../utils/cloudinary.js'

const SALT_ROUNDS = 10

function signToken(org) {
  return jwt.sign(
    { sub: org._id.toString(), role: org.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  )
}

export async function register(req, res, next) {
  try {
    const { name, email, phone, password, description } = req.body

    const existing = await Organization.exists({ email })
    if (existing) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      })
    }

    let logo = ''
    if (req.file) {
      try {
        const uploaded = await uploadBufferToCloudinary(req.file.buffer, 'eventhive/organizations')
        logo = uploaded.secure_url
      } catch (error) {
        console.error('Cloudinary logo upload failed:', error.message)
        return res.status(502).json({
          error: 'Logo upload failed. Check the Cloudinary settings or register without a logo.',
          errors: { logo: 'Logo upload failed. Please try again or skip the logo.' },
        })
      }
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)
    const org = await Organization.create({
      name,
      email,
      phone,
      password: hashedPassword,
      logo,
      description,
    })

    return res.status(201).json({ token: signToken(org), org })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      })
    }
    next(error)
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body
    const org = await Organization.findOne({ email }).select('+password')

    if (!org) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    const passwordMatches = await bcrypt.compare(password, org.password)
    if (!passwordMatches) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    if (!org.isActive) {
      return res.status(403).json({ error: 'This account has been deactivated.' })
    }

    return res.json({ token: signToken(org), org })
  } catch (error) {
    next(error)
  }
}

export function me(req, res) {
  return res.json({ org: req.org })
}

export function logout(_req, res) {
  return res.json({ message: 'Logged out successfully.' })
}
