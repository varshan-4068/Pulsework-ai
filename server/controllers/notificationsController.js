import mongoose from 'mongoose'
import { Notification } from '../models.js'
import { toNotificationDto } from '../utils.js'

function buildNotificationFilter(user) {
  const base = { dismissedBy: { $ne: user.id } }
  if (user?.isAdmin) {
    return base
  }
  if (!user?.teamId) {
    return { _id: null }
  }
  return {
    ...base,
    audience: 'team',
    team: user.teamId,
  }
}

export async function getNotifications(req, res) {
  try {
    const items = await Notification.find(buildNotificationFilter(req.user))
      .sort({ createdAt: -1 })
      .limit(30)
    res.json(items.map((doc) => toNotificationDto(doc, req.user.id)))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export async function markAsRead(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid notification ID' })
    }
    const filter = { _id: req.params.id }
    if (!req.user?.isAdmin) {
      if (!req.user?.teamId) {
        return res.status(403).json({ message: 'Not authorized to access this notification' })
      }
      filter.audience = 'team'
      filter.team = req.user.teamId
    }
    const updated = await Notification.findOneAndUpdate(
      filter,
      { $addToSet: { readBy: req.user.id } },
      { new: true },
    )
    if (!updated) return res.status(404).json({ message: 'Notification not found' })
    res.json(toNotificationDto(updated, req.user.id))
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

export async function markAllAsRead(req, res) {
  try {
    await Notification.updateMany(
      buildNotificationFilter(req.user),
      { $addToSet: { readBy: req.user.id } },
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

export async function clearNotifications(req, res) {
  try {
    await Notification.updateMany(
      buildNotificationFilter(req.user),
      { $addToSet: { dismissedBy: req.user.id } },
    )
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
