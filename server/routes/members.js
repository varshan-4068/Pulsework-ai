import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAdmin, requireAuth } from '../config/auth.js'
import { Notification, User } from '../models.js'
import { EMAIL_RE, toDto, toMemberDto } from '../utils.js'

export function createMembersRouter(getIO) {
  const router = Router()

  async function notifyAdminChange(req, { title, message, type = 'info', targetName = '', member = null, deletedId = null }) {
    const actorName = req.user.fullName || req.user.email || 'Admin'
    const doc = await Notification.create({
      title,
      message,
      type,
      actorName,
      targetName,
      readBy: [],
      dismissedBy: [],
    })
    const notification = toDto(doc)
    notification.read = false

    const io = getIO()
    if (io) {
      io.to('workspace').emit('workspace:notification', notification)
      if (member) {
        io.to('workspace').emit('workspace:member-updated', toMemberDto(member, false))
        if (member.isActive === false) {
          io.to(`user:${member._id.toString()}`).emit('workspace:account-deactivated', {
            message: 'Your account has been deactivated by an administrator.',
          })
        }
      }
      if (deletedId) {
        io.to('workspace').emit('workspace:member-deleted', { id: deletedId })
      }
    }
    return notification
  }

  router.get('/', requireAuth, async (req, res) => {
    try {
      const isAdmin = Boolean(req.user?.isAdmin)
      const filter = isAdmin ? {} : { isAdmin: { $ne: true } }
      const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 })
      res.json(users.map((u) => toMemberDto(u, isAdmin)))
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  })

  router.post('/', requireAuth, (_req, res) => {
    res.status(403).json({
      message: 'External members cannot be added. Team members come from signed-in users.',
    })
  })

  router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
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

      const actor = req.user.fullName || req.user.email || 'Admin'
      await notifyAdminChange(req, {
        title: 'Member Settings Updated',
        message: `${updated.fullName} (${updated.role}, ${updated.status}) was updated by ${actor}.`,
        targetName: updated.fullName,
        member: updated,
      })
      res.json(toMemberDto(updated, true))
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ message: 'Email is already in use' })
      }
      res.status(400).json({ message: err.message })
    }
  })

  router.post('/:id/report', requireAuth, requireAdmin, async (req, res) => {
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

      const actor = req.user.fullName || req.user.email || 'Admin'
      await notifyAdminChange(req, {
        title: clear ? 'Member Report Cleared' : 'Member Reported',
        message: clear
          ? `Report for ${updated.fullName} was cleared by ${actor}.`
          : `${updated.fullName} was flagged by ${actor}.`,
        targetName: updated.fullName,
        member: updated,
      })
      res.json(toMemberDto(updated, true))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })

  router.patch('/:id/activation', requireAuth, requireAdmin, async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid member ID' })
      }
      if (req.params.id === req.user.id) {
        return res.status(400).json({ message: 'You cannot deactivate your own admin account' })
      }
      const existing = await User.findById(req.params.id).select('-passwordHash')
      if (!existing) {
        return res.status(404).json({ message: 'Member not found' })
      }

      const nextActive =
        typeof req.body?.isActive === 'boolean'
          ? req.body.isActive
          : existing.isActive === false

      existing.isActive = nextActive
      existing.deactivatedAt = nextActive ? null : new Date()
      await existing.save()

      const actorName = req.user.fullName || req.user.email || 'Admin'
      const notification = await notifyAdminChange(req, {
        title: nextActive ? 'Account Activated' : 'Account Deactivated',
        message: `${existing.fullName} (${existing.email}) was ${nextActive ? 'activated' : 'deactivated'} by ${actorName}.`,
        type: nextActive ? 'account_activated' : 'account_deactivated',
        targetName: existing.fullName,
        member: existing,
      })

      res.json({ member: toMemberDto(existing, true), notification })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })

  router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid member ID' })
      }
      if (req.params.id === req.user.id) {
        return res.status(400).json({ message: 'You cannot delete your own admin account' })
      }
      const deleted = await User.findByIdAndDelete(req.params.id)
      if (!deleted) return res.status(404).json({ message: 'Member not found' })

      const actor = req.user.fullName || req.user.email || 'Admin'
      await notifyAdminChange(req, {
        title: 'Member Removed',
        message: `${deleted.fullName} (${deleted.email}) was removed by ${actor}.`,
        targetName: deleted.fullName,
        deletedId: req.params.id,
      })
      res.json({ deleted: true, id: req.params.id })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  })

  return router
}
