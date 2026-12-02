import { Router } from 'express'
import Task from '../models/Task.js'

const router = Router()

function serializeTask(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description,
    priority: doc.priority,
    status: doc.status,
    assignee: doc.assignee,
    dueDate: doc.dueDate,
  }
}

router.get('/', async (_req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 })
    return res.json(tasks.map(serializeTask))
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load tasks' })
  }
})

router.post('/', async (req, res) => {
  try {
    const { title, description, priority, status, assignee, dueDate } = req.body
    const task = await Task.create({
      title,
      description,
      priority,
      status,
      assignee,
      dueDate,
    })
    return res.status(201).json(serializeTask(task))
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to create task' })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { title, description, priority, status, assignee, dueDate } = req.body
    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      { title, description, priority, status, assignee, dueDate },
      { new: true, runValidators: true },
    )
    if (!updated) {
      return res.status(404).json({ message: 'Task not found' })
    }
    return res.json(serializeTask(updated))
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to update task' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Task.findByIdAndDelete(req.params.id)
    if (!deleted) {
      return res.status(404).json({ message: 'Task not found' })
    }
    return res.json({ deleted: true, id: req.params.id })
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to delete task' })
  }
})

export default router
