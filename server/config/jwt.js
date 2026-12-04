import jwt from 'jsonwebtoken'
import { User } from '../models.js'

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'pulseworks_dev_secret')
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production')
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
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
    const dbUser = await User.findById(payload.id).select('email fullName isAdmin')
    if (!dbUser) {
      return res.status(401).json({ message: 'Invalid or expired token' })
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
