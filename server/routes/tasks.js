import { Router } from 'express'
import mongoose from 'mongoose'
import { requireAuth } from '../config/auth.js'
import { Task } from '../models.js'
import { toDto } from '../utils.js'

function pickTaskFields(body) {
  const fields = {}
  for (const key of ['title', 'description', 'priority', 'status', 'assignee', 'dueDate']) {
    if (typeof body?.[key] === 'string') {
      fields[key] = body[key].trim()
    }
  }
  return fields
}

const router = Router()

router.get('/', requireAuth, async (_req, res) => {
  try {
    const items = await Task.find().sort({ createdAt: -1 })
    res.json(items.map(toDto))
  } catch {
    res.status(500).json({ message: 'Failed to load tasks' })
  }
})

router.post('/', requireAuth, async (req, res) => {
  try {
    const created = await Task.create(pickTaskFields(req.body))
    res.status(201).json(toDto(created))
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.put('/:id', requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' })
    }
    const updated = await Task.findByIdAndUpdate(req.params.id, pickTaskFields(req.body), {
      new: true,
      runValidators: true,
    })
    if (!updated) return res.status(404).json({ message: 'Task not found' })
    res.json(toDto(updated))
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

router.delete('/:id', requireAuth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid task ID' })
    }
    const deleted = await Task.findByIdAndDelete(req.params.id)
    if (!deleted) return res.status(404).json({ message: 'Task not found' })
    res.json({ deleted: true, id: req.params.id })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
})

export default router
