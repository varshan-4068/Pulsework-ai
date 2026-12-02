import crypto from 'node:crypto'
import { Router } from 'express'
import User from '../models/User.js'

const router = Router()

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':')
  if (!salt || !key) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const keyBuffer = Buffer.from(key, 'hex')
  if (derived.length !== keyBuffer.length) return false
  return crypto.timingSafeEqual(derived, keyBuffer)
}

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password } = req.body
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required' })
    }

    const existing = await User.findOne({ email: email.toLowerCase() })
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' })
    }

    const user = await User.create({
      fullName,
      email,
      passwordHash: hashPassword(password),
    })

    return res.status(201).json({
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
    })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Registration failed' })
  }
})

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }

    return res.json({
      id: user._id.toString(),
      fullName: user.fullName,
      email: user.email,
    })
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Login failed' })
  }
})

export default router
