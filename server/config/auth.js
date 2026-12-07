import rateLimit from 'express-rate-limit'
import jwt from 'jsonwebtoken'
import { User } from '../models.js'

const JWT_SECRET = process.env.JWT_SECRET?.trim()
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in server/.env')
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
}

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isAdmin: Boolean(user.isAdmin),
    },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '7d' },
  )
}

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    const payload = verifyToken(token)
    const dbUser = await User.findById(payload.id).select('email fullName isAdmin isActive')
    if (!dbUser) {
      return res.status(401).json({ message: 'Invalid or expired token' })
    }
    if (dbUser.isActive === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact an administrator.' })
    }
    req.user = {
      id: dbUser._id.toString(),
      email: dbUser.email,
      fullName: dbUser.fullName,
      isAdmin: Boolean(dbUser.isAdmin),
    }
    return next()
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ message: 'Admin access required' })
  }
  return next()
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters'
  if (password.length > 128) return 'Password must be 128 characters or less'
  if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter'
  if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter'
  if (!/[0-9]/.test(password)) return 'Password must include a number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include a special character'
  return ''
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.',
  },
})

export const registerRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many registration attempts. Please try again after 15 minutes.',
  },
})

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI requests. Please try again after one minute.',
  },
})
