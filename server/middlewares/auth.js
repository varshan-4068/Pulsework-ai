import { verifyToken } from '../config/auth.js'
import { User } from '../models.js'
import { resolveIsAdmin } from '../utils.js'

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) {
    return res.status(401).json({ message: 'Authentication required' })
  }
  try {
    const payload = verifyToken(token)
    const dbUser = await User.findById(payload.id)
      .select('email fullName isAdmin isActive isLocked approvalStatus team')
      .populate('team', 'name')
    if (!dbUser) {
      return res.status(401).json({ message: 'Invalid or expired token' })
    }
    if (dbUser.approvalStatus === 'pending') {
      return res.status(403).json({ message: 'Your account is pending admin approval and team assignment.' })
    }
    if (dbUser.approvalStatus === 'rejected') {
      return res.status(403).json({ message: 'Your registration request was declined by an administrator.' })
    }
    if (dbUser.isActive === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact an administrator.' })
    }
    if (dbUser.isLocked) {
      return res.status(423).json({ message: 'Your account is locked. Please ask an administrator to unlock it.' })
    }
    req.user = {
      id: dbUser._id.toString(),
      email: dbUser.email,
      fullName: dbUser.fullName,
      isAdmin: resolveIsAdmin(dbUser),
      teamId: dbUser.team?._id?.toString() || null,
      teamName: dbUser.team?.name || '',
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
