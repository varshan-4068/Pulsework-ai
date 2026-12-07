import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../config/auth.js'
import { Notification } from '../models.js'
import { toNotificationDto } from '../utils.js'

const router = Router()

router.get('/', requireAuth, async (req, res) => {
  try {
    const items = await Notification.find({ dismissedBy: { $ne: req.user.id } })
      .sort({ createdAt: -1 })
      .limit(30)
    res.json(items.map((doc) => toNotificationDto(doc, req.user.id)))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.patch('/:id/read', requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid notification ID' })
    }
    const updated = await Notification.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { readBy: req.user.id } },
      { new: true },
    )
    if (!updated) return res.status(404).json({ message: 'Notification not found' })
    res.json(toNotificationDto(updated, req.user.id))
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.post('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany(
      { dismissedBy: { $ne: req.user.id } },
      { $addToSet: { readBy: req.user.id } },
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

router.post('/clear', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany(
      { dismissedBy: { $ne: req.user.id } },
      { $addToSet: { dismissedBy: req.user.id } },
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

export default router
