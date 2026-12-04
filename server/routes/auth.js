import bcrypt from 'bcrypt'
import { Router } from 'express'
import { requireAuth, signToken } from '../config/jwt.js'
import { User } from '../models.js'

const router = Router()
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const authHits = new Map()

function rateLimitAuth(req, res, next) {
  const ip = req.ip || 'unknown'
  const now = Date.now()
  const windowMs = 15 * 60 * 1000
  const entry = authHits.get(ip)
  if (!entry || now > entry.resetAt) {
    authHits.set(ip, { count: 1, resetAt: now + windowMs })
    return next()
  }
  if (entry.count >= 30) {
    return res.status(429).json({ message: 'Too many attempts. Please try again later.' })
  }
  entry.count += 1
  return next()
}

function toAuthUser(doc) {
  const isAdmin = Boolean(doc.isAdmin)
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    email: doc.email,
    isAdmin,
    role: doc.role || (isAdmin ? 'Admin' : 'Member'),
    status: doc.status || 'Active',
  }
}

function isAdminEmail(email) {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return Boolean(configured && configured === email.toLowerCase())
}

export async function ensureDefaultAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const passwordHashEnv = process.env.ADMIN_PASSWORD_HASH?.trim()
  const passwordEnv = process.env.ADMIN_PASSWORD

  if (!email || (!passwordHashEnv && !passwordEnv)) {
    console.warn('Admin account not seeded: set ADMIN_EMAIL and ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD) in server/.env')
    return
  }

  await User.updateMany(
    { email: { $ne: email }, isAdmin: true },
    { $set: { isAdmin: false, role: 'Member' } },
  )

  const existing = await User.findOne({ email })
  if (existing) {
    existing.isAdmin = true
    if (passwordHashEnv) existing.passwordHash = passwordHashEnv
    if (!existing.role || existing.role === 'Member') existing.role = 'Admin'
    await existing.save()
    return
  }

  const passwordHash = passwordHashEnv || (await bcrypt.hash(passwordEnv, 10))
  await User.create({
    fullName: 'Workspace Admin',
    email,
    passwordHash,
    isAdmin: true,
    role: 'Admin',
    status: 'Active',
    lastLoginAt: new Date(),
  })
  console.log(`Admin account ready: ${email}`)
}

router.post('/register', rateLimitAuth, async (req, res) => {
  try {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''

    if (fullName.length < 2 || fullName.length > 100 || !EMAIL_RE.test(email) || password.length < 6 || password.length > 128) {
      return res.status(400).json({ message: 'Provide a valid name, email, and password (6+ characters)' })
    }
    if (isAdminEmail(email)) {
      return res.status(403).json({ message: 'This email is reserved for the workspace admin' })
    }
    if (await User.findOne({ email })) {
      return res.status(409).json({ message: 'Email is already registered' })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    const created = await User.create({
      fullName,
      email,
      passwordHash,
      isAdmin: false,
      role: 'Member',
      status: 'Active',
      lastLoginAt: new Date(),
    })
    const user = toAuthUser(created)
    res.status(201).json({ token: signToken(user), user })
  } catch (err) {
    console.error('Register error:', err.message)
    res.status(500).json({ message: 'Unable to create account' })
  }
})

router.post('/login', rateLimitAuth, async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!EMAIL_RE.test(email) || !password || password.length > 128) {
      return res.status(400).json({ message: 'Valid email and password are required' })
    }
    const found = await User.findOne({ email })
    if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    found.lastLoginAt = new Date()
    found.isAdmin = isAdminEmail(found.email)
    await found.save()
    const user = toAuthUser(found)
    res.json({ token: signToken(user), user })
  } catch (err) {
    console.error('Login error:', err.message)
    res.status(500).json({ message: 'Unable to sign in' })
  }
})

router.get('/me', requireAuth, async (req, res) => {
  try {
    const found = await User.findById(req.user.id)
    if (!found) {
      return res.status(401).json({ message: 'User account not found' })
    }
    res.json({ user: toAuthUser(found) })
  } catch (err) {
    console.error('Auth me error:', err.message)
    res.status(500).json({ message: 'Unable to verify session' })
  }
})

export default router
