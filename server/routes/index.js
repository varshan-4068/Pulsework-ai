import { Router } from 'express'
import mongoose from 'mongoose'
import { dbStatus } from '../config/db.js'
import { requireAdmin, requireAuth } from '../config/jwt.js'
import { Task, User } from '../models.js'
import ai from './ai.js'
import auth from './auth.js'
import files from './files.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function pickTaskFields(body) {
  const fields = {}
  for (const key of ['title', 'description', 'priority', 'status', 'assignee', 'dueDate']) {
    if (typeof body?.[key] === 'string') {
      fields[key] = body[key].trim()
    }
  }
  return fields
}

function toDto(doc) {
  const obj = doc.toObject()
  obj.id = obj._id.toString()
  delete obj._id
  delete obj.__v
  return obj
}

function crud(Model, name, pickFields) {
  const r = Router()
  r.get('/', async (_req, res) => {
    try {
      res.json((await Model.find().sort({ createdAt: -1 })).map(toDto))
    } catch {
      res.status(500).json({ message: `Failed to load ${name.toLowerCase()}s` })
    }
  })
  r.post('/', async (req, res) => {
    try {
      res.status(201).json(toDto(await Model.create(pickFields(req.body))))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })
  r.put('/:id', async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: `Invalid ${name.toLowerCase()} ID` })
      }
      const updated = await Model.findByIdAndUpdate(req.params.id, pickFields(req.body), {
        new: true,
        runValidators: true,
      })
      if (!updated) return res.status(404).json({ message: `${name} not found` })
      res.json(toDto(updated))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })
  r.delete('/:id', async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: `Invalid ${name.toLowerCase()} ID` })
      }
      const deleted = await Model.findByIdAndDelete(req.params.id)
      if (!deleted) return res.status(404).json({ message: `${name} not found` })
      res.json({ deleted: true, id: req.params.id })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })
  return r
}

function toMemberDto(userDoc, includeAdmin = false) {
  const isAdmin = Boolean(userDoc.isAdmin)
  const dto = {
    id: userDoc._id.toString(),
    name: userDoc.fullName,
    email: userDoc.email,
    role: userDoc.role || (isAdmin ? 'Admin' : 'Member'),
    status: userDoc.status || 'Active',
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt,
  }
  if (includeAdmin) {
    dto.isAdmin = isAdmin
    dto.reported = Boolean(userDoc.reported)
    dto.reportReason = userDoc.reportReason || ''
    dto.reportedAt = userDoc.reportedAt || null
  }
  return dto
}

const membersRouter = Router()

membersRouter.get('/', async (req, res) => {
  try {
    const isAdmin = Boolean(req.user?.isAdmin)
    const filter = isAdmin ? {} : { isAdmin: { $ne: true } }
    const users = await User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
    res.json(users.map((u) => toMemberDto(u, isAdmin)))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

membersRouter.post('/', (_req, res) => {
  res.status(403).json({
    message: 'External members cannot be added. Team members come from signed-in users.',
  })
})

membersRouter.put('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid member ID' })
    }
    const { name, role, email, status } = req.body
    const updates = {}
    if (typeof name === 'string' && name.trim()) updates.fullName = name.trim()
    if (typeof role === 'string' && role.trim()) updates.role = role.trim()
    if (typeof email === 'string' && email.trim()) {
      const normalized = email.trim().toLowerCase()
      if (!EMAIL_RE.test(normalized)) {
        return res.status(400).json({ message: 'Enter a valid email address' })
      }
      updates.email = normalized
    }
    if (status === 'Active' || status === 'Away') updates.status = status

    const updated = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash')
    if (!updated) return res.status(404).json({ message: 'Member not found' })
    res.json(toMemberDto(updated, true))
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'Email is already in use' })
    }
    res.status(400).json({ message: err.message })
  }
})

membersRouter.post('/:id/report', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid member ID' })
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot report your own admin account' })
    }
    const clear = Boolean(req.body?.clear)
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : ''
    if (!clear && (reason.length < 3 || reason.length > 300)) {
      return res.status(400).json({ message: 'Report reason must be 3 to 300 characters' })
    }
    const updates = clear
      ? { reported: false, reportReason: '', reportedAt: null }
      : { reported: true, reportReason: reason, reportedAt: new Date() }
    const updated = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).select('-passwordHash')
    if (!updated) return res.status(404).json({ message: 'Member not found' })
    res.json(toMemberDto(updated, true))
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

membersRouter.delete('/:id', requireAdmin, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid member ID' })
    }
    if (req.params.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own admin account' })
    }
    const deleted = await User.findByIdAndDelete(req.params.id)
    if (!deleted) return res.status(404).json({ message: 'Member not found' })
    res.json({ deleted: true, id: req.params.id })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

const router = Router()

router.get('/health', (_req, res) => {
  res.json({ ok: true, dbState: dbStatus() })
})

router.use('/auth', auth)
router.use('/ai', requireAuth, ai)
router.use('/tasks', requireAuth, crud(Task, 'Task', pickTaskFields))
router.use('/members', requireAuth, membersRouter)
router.use('/files', requireAuth, files)

export default router
