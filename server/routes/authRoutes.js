import { Router } from 'express'
import { login, logout, me, register } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import { authLimiter } from '../middleware/rateLimit.js'
import { validate } from '../middleware/validate.js'
import { uploadSingleImage } from '../utils/upload.js'
import { loginSchema, registerSchema } from '../validators/authSchemas.js'

export const authRouter = Router()

authRouter.post('/register', authLimiter, uploadSingleImage('logo'), validate(registerSchema), register)
authRouter.post('/login', authLimiter, validate(loginSchema), login)
authRouter.get('/me', protect, me)
authRouter.post('/logout', protect, logout)
