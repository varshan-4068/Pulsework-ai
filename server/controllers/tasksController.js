import mongoose from 'mongoose'
import { Notification, Task, Team } from '../models.js'
import { emitNotification, toDto } from '../utils.js'

function pickTaskFields(body) {
  const fields = {}
  for (const key of ['title', 'description', 'priority', 'status', 'assignee', 'dueDate']) {
    if (typeof body?.[key] === 'string') {
      fields[key] = body[key].trim()
    }
  }
  return fields
}

export function createTasksController(getIO) {
  async function getTasks(req, res) {
    try {
      const isAdmin = Boolean(req.user?.isAdmin)
      if (!isAdmin && !req.user?.teamId) {
        return res.json([])
      }
      const filter = isAdmin ? {} : { team: req.user.teamId }
      const items = await Task.find(filter).populate('team', 'name').sort({ createdAt: -1 })
      res.json(items.map(toDto))
    } catch {
      res.status(500).json({ message: 'Failed to load tasks' })
    }
  }

  async function createTask(req, res) {
    try {
      const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId.trim() : ''
      if (!mongoose.isValidObjectId(teamId)) {
        return res.status(400).json({ message: 'Please select a valid team for this task' })
      }
      const teamDoc = await Team.findById(teamId)
      if (!teamDoc) {
        return res.status(404).json({ message: 'Selected team not found' })
      }

      const fields = pickTaskFields(req.body)
      fields.team = teamDoc._id
      const created = await Task.create(fields)
      await created.populate('team', 'name')

      const actorName = req.user.fullName || req.user.email || 'Admin'
      await emitNotification(Notification, getIO, {
        title: 'Task Assigned',
        message: `${actorName} assigned task "${created.title}" to ${teamDoc.name} (${created.assignee}).`,
        type: 'task_created',
        actorName,
        targetName: created.title,
        audience: 'team',
        teamId: teamDoc._id.toString(),
      })

      res.status(201).json(toDto(created))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function updateTask(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid task ID' })
      }
      const existing = await Task.findById(req.params.id)
      if (!existing) return res.status(404).json({ message: 'Task not found' })

      const isAdmin = Boolean(req.user?.isAdmin)
      const actorName = req.user.fullName || req.user.email || 'User'

      if (!isAdmin) {
        if (!req.user?.teamId || existing.team?.toString() !== req.user.teamId) {
          return res.status(403).json({ message: 'You can only access tasks assigned to your team' })
        }
        const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : ''
        if (!['Open', 'In Progress', 'Completed'].includes(nextStatus)) {
          return res.status(403).json({ message: 'Only admins can edit task details' })
        }
        existing.status = nextStatus
        await existing.save()
        await existing.populate('team', 'name')

        await emitNotification(Notification, getIO, {
          title: 'Task Status Updated',
          message: `${actorName} updated "${existing.title}" status to ${nextStatus}.`,
          type: 'task_updated',
          actorName,
          targetName: existing.title,
          audience: 'admins',
          teamId: existing.team?._id?.toString() || null,
        })

        return res.json(toDto(existing))
      }

      const fields = pickTaskFields(req.body)
      if (req.body?.teamId !== undefined) {
        const teamId = typeof req.body.teamId === 'string' ? req.body.teamId.trim() : ''
        if (!mongoose.isValidObjectId(teamId)) {
          return res.status(400).json({ message: 'Please select a valid team for this task' })
        }
        const teamDoc = await Team.findById(teamId)
        if (!teamDoc) {
          return res.status(404).json({ message: 'Selected team not found' })
        }
        fields.team = teamDoc._id
      }

      const updated = await Task.findByIdAndUpdate(req.params.id, fields, {
        new: true,
        runValidators: true,
      }).populate('team', 'name')

      const targetTeamId = updated.team?._id?.toString() || null
      await emitNotification(Notification, getIO, {
        title: 'Task Updated',
        message: `${actorName} updated task "${updated.title}"${updated.team?.name ? ` in ${updated.team.name}` : ''}.`,
        type: 'task_updated',
        actorName,
        targetName: updated.title,
        audience: targetTeamId ? 'team' : 'admins',
        teamId: targetTeamId,
      })

      res.json(toDto(updated))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function deleteTask(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid task ID' })
      }
      const deleted = await Task.findByIdAndDelete(req.params.id).populate('team', 'name')
      if (!deleted) return res.status(404).json({ message: 'Task not found' })

      const actorName = req.user.fullName || req.user.email || 'Admin'
      const targetTeamId = deleted.team?._id?.toString() || null
      await emitNotification(Notification, getIO, {
        title: 'Task Deleted',
        message: `${actorName} deleted task "${deleted.title}"${deleted.team?.name ? ` from ${deleted.team.name}` : ''}.`,
        type: 'task_deleted',
        actorName,
        targetName: deleted.title,
        audience: targetTeamId ? 'team' : 'admins',
        teamId: targetTeamId,
      })

      res.json({ deleted: true, id: req.params.id })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  return { getTasks, createTask, updateTask, deleteTask }
}
