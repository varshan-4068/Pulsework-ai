import { Router } from 'express'
import Member from '../models/Member.js'

const router = Router()

function serializeMember(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    role: doc.role,
    email: doc.email,
    status: doc.status,
  }
}

router.get('/', async (_req, res) => {
  try {
    const members = await Member.find().sort({ createdAt: -1 })
    return res.json(members.map(serializeMember))
  } catch (error) {
    return res.status(500).json({ message: error.message || 'Failed to load members' })
  }
})

router.post('/', async (req, res) => {
  try {
    const { name, role, email, status } = req.body
    const member = await Member.create({ name, role, email, status })
    return res.status(201).json(serializeMember(member))
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to add member' })
  }
})

router.put('/:id', async (req, res) => {
  try {
    const { name, role, email, status } = req.body
    const updated = await Member.findByIdAndUpdate(
      req.params.id,
      { name, role, email, status },
      { new: true, runValidators: true },
    )
    if (!updated) {
      return res.status(404).json({ message: 'Member not found' })
    }
    return res.json(serializeMember(updated))
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to update member' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Member.findByIdAndDelete(req.params.id)
    if (!deleted) {
      return res.status(404).json({ message: 'Member not found' })
    }
    return res.json({ deleted: true, id: req.params.id })
  } catch (error) {
    return res.status(400).json({ message: error.message || 'Failed to delete member' })
  }
})

export default router
