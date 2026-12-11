import mongoose from 'mongoose'
import { Notification, Team, User } from '../models.js'
import { EMAIL_RE, emitNotification, isAdminEmail, isAdminTeamName, toMemberDto } from '../utils.js'

export function createMembersController(getIO) {
  async function notifyAdminChange(
    req,
    { title, message, type = 'info', targetName = '', audience = 'admins', teamId = null, member = null, deletedId = null },
  ) {
    const actorName = req.user.fullName || req.user.email || 'Admin'
    const notification = await emitNotification(Notification, getIO, {
      title,
      message,
      type,
      actorName,
      targetName,
      audience,
      teamId,
    })

    const io = typeof getIO === 'function' ? getIO() : null
    if (io) {
      if (member) {
        const memberId = member._id.toString()
        const memberTeamId = member.team?._id?.toString() || member.team?.toString() || null
        const memberPayload = toMemberDto(member, false)
        const targetRooms = io.to('admins').to(`user:${memberId}`)
        if (memberTeamId) {
          targetRooms.to(`team:${memberTeamId}`).emit('workspace:member-updated', memberPayload)
        } else {
          targetRooms.emit('workspace:member-updated', memberPayload)
        }
        if (member.isActive === false) {
          io.to(`user:${memberId}`).emit('workspace:account-deactivated', {
            message: 'Your account has been deactivated by an administrator.',
          })
        }
      }
      if (deletedId) {
        if (teamId) {
          io.to('admins').to(`team:${teamId}`).emit('workspace:member-deleted', { id: deletedId })
        } else {
          io.to('admins').emit('workspace:member-deleted', { id: deletedId })
        }
      }
    }
    return notification
  }

  async function getMembers(req, res) {
    try {
      const isAdmin = Boolean(req.user?.isAdmin)
      if (!isAdmin && !req.user?.teamId) {
        return res.json([])
      }
      const filter = isAdmin
        ? { approvalStatus: { $nin: ['pending', 'rejected'] } }
        : {
            isAdmin: { $ne: true },
            approvalStatus: { $nin: ['pending', 'rejected'] },
            team: req.user.teamId,
          }
      const users = await User.find(filter)
        .select('-passwordHash')
        .populate('team', 'name')
        .sort({ createdAt: -1 })
      res.json(users.map((u) => toMemberDto(u, isAdmin)))
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  }

  async function getPendingSignins(_req, res) {
    try {
      const users = await User.find({ approvalStatus: { $in: ['pending', 'rejected'] } })
        .select('-passwordHash')
        .populate('team', 'name')
        .sort({ createdAt: -1 })
      res.json(users.map((u) => toMemberDto(u, true)))
    } catch (err) {
      res.status(500).json({ message: err.message })
    }
  }

  async function approveMember(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid user ID' })
      }
      const teamId = typeof req.body?.teamId === 'string' ? req.body.teamId.trim() : ''
      if (!mongoose.isValidObjectId(teamId)) {
        return res.status(400).json({ message: 'Please select a valid team to assign this member' })
      }
      const teamDoc = await Team.findById(teamId)
      if (!teamDoc) {
        return res.status(404).json({ message: 'Selected team not found' })
      }

      const existing = await User.findById(req.params.id).select('-passwordHash').populate('team', 'name')
      if (!existing) {
        return res.status(404).json({ message: 'Sign-in request not found' })
      }
      if (existing.isAdmin) {
        return res.status(400).json({ message: 'Admin accounts do not require approval' })
      }

      const isAdminTeam = isAdminTeamName(teamDoc.name)
      const requestedRole = typeof req.body?.role === 'string' ? req.body.role.trim() : ''
      const role =
        isAdminTeam && (!requestedRole || requestedRole === 'Member')
          ? 'Admin'
          : requestedRole || existing.role || 'Member'
      existing.approvalStatus = 'approved'
      existing.isActive = true
      existing.deactivatedAt = null
      existing.team = teamDoc._id
      existing.isAdmin = isAdminTeam || isAdminEmail(existing.email)
      existing.role = role
      await existing.save()
      await existing.populate('team', 'name')

      const actorName = req.user.fullName || req.user.email || 'Admin'
      const notification = await notifyAdminChange(req, {
        title: 'Sign-in Approved',
        message: `${existing.fullName} (${existing.email}) was approved and assigned to ${teamDoc.name} by ${actorName}.`,
        type: 'account_approved',
        targetName: existing.fullName,
        audience: 'team',
        teamId: teamDoc._id.toString(),
        member: existing,
      })

      res.json({ member: toMemberDto(existing, true), notification })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function rejectMember(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid user ID' })
      }
      const existing = await User.findById(req.params.id).select('-passwordHash').populate('team', 'name')
      if (!existing) {
        return res.status(404).json({ message: 'Sign-in request not found' })
      }
      if (existing.isAdmin) {
        return res.status(400).json({ message: 'Cannot reject an admin account' })
      }

      existing.approvalStatus = 'rejected'
      existing.isActive = false
      existing.team = null
      await existing.save()

      const actorName = req.user.fullName || req.user.email || 'Admin'
      const notification = await notifyAdminChange(req, {
        title: 'Sign-in Declined',
        message: `${existing.fullName} (${existing.email}) sign-in request was declined by ${actorName}.`,
        type: 'account_rejected',
        targetName: existing.fullName,
        audience: 'admins',
      })

      res.json({ member: toMemberDto(existing, true), notification })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  function createMember(_req, res) {
    res.status(403).json({
      message: 'External members cannot be added. Team members come from signed-in users.',
    })
  }

  async function updateMember(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid member ID' })
      }
      const existing = await User.findById(req.params.id).select('-passwordHash').populate('team', 'name')
      if (!existing) return res.status(404).json({ message: 'Member not found' })

      const { name, role, email, status, teamId } = req.body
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
      const effectiveEmail = updates.email || existing.email
      if (status === 'Active' || status === 'Away') updates.status = status
      if (teamId !== undefined) {
        if (!teamId) {
          updates.team = null
          updates.isAdmin = isAdminEmail(effectiveEmail)
        } else {
          if (!mongoose.isValidObjectId(teamId)) {
            return res.status(400).json({ message: 'Invalid team ID' })
          }
          const teamDoc = await Team.findById(teamId)
          if (!teamDoc) {
            return res.status(404).json({ message: 'Team not found' })
          }
          const isAdminTeam = isAdminTeamName(teamDoc.name)
          updates.team = teamDoc._id
          updates.isAdmin = isAdminTeam || isAdminEmail(effectiveEmail)
          if (isAdminTeam && (!updates.role || updates.role === 'Member') && existing.role === 'Member') {
            updates.role = 'Admin'
          }
        }
      }

      const updated = await User.findByIdAndUpdate(req.params.id, updates, {
        new: true,
        runValidators: true,
      })
        .select('-passwordHash')
        .populate('team', 'name')
      if (!updated) return res.status(404).json({ message: 'Member not found' })

      const actor = req.user.fullName || req.user.email || 'Admin'
      const updatedTeamId = updated.team?._id?.toString() || null
      await notifyAdminChange(req, {
        title: 'Member Settings Updated',
        message: `${updated.fullName} (${updated.role}, ${updated.status}) was updated by ${actor}.`,
        type: 'member_updated',
        targetName: updated.fullName,
        audience: updatedTeamId ? 'team' : 'admins',
        teamId: updatedTeamId,
        member: updated,
      })
      res.json(toMemberDto(updated, true))
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json({ message: 'Email is already in use' })
      }
      res.status(400).json({ message: err.message })
    }
  }

  async function reportMember(req, res) {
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
      })
        .select('-passwordHash')
        .populate('team', 'name')
      if (!updated) return res.status(404).json({ message: 'Member not found' })

      const actor = req.user.fullName || req.user.email || 'Admin'
      await notifyAdminChange(req, {
        title: clear ? 'Member Report Cleared' : 'Member Reported',
        message: clear
          ? `Report for ${updated.fullName} was cleared by ${actor}.`
          : `${updated.fullName} was flagged by ${actor}.`,
        type: 'member_reported',
        targetName: updated.fullName,
        audience: 'admins',
        member: updated,
      })
      res.json(toMemberDto(updated, true))
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function toggleMemberActivation(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid member ID' })
      }
      if (req.params.id === req.user.id) {
        return res.status(400).json({ message: 'You cannot deactivate your own admin account' })
      }
      const existing = await User.findById(req.params.id).select('-passwordHash').populate('team', 'name')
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
      const memberTeamId = existing.team?.toString() || null
      const notification = await notifyAdminChange(req, {
        title: nextActive ? 'Account Activated' : 'Account Deactivated',
        message: `${existing.fullName} (${existing.email}) was ${nextActive ? 'activated' : 'deactivated'} by ${actorName}.`,
        type: nextActive ? 'account_activated' : 'account_deactivated',
        targetName: existing.fullName,
        audience: memberTeamId ? 'team' : 'admins',
        teamId: memberTeamId,
        member: existing,
      })

      res.json({ member: toMemberDto(existing, true), notification })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function unlockMember(req, res) {
    try {
      if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid member ID' })
      }
      const existing = await User.findById(req.params.id).select('-passwordHash').populate('team', 'name').populate('team', 'name')
      if (!existing) {
        return res.status(404).json({ message: 'Member not found' })
      }

      existing.isLocked = false
      existing.lockedAt = null
      existing.failedLoginAttempts = 0
      await existing.save()

      const actorName = req.user.fullName || req.user.email || 'Admin'
      const memberTeamId = existing.team?._id?.toString() || null
      const notification = await notifyAdminChange(req, {
        title: 'Account Unlocked',
        message: `${existing.fullName} (${existing.email}) was unlocked by ${actorName}.`,
        type: 'account_unlocked',
        targetName: existing.fullName,
        audience: memberTeamId ? 'team' : 'admins',
        teamId: memberTeamId,
        member: existing,
      })

      res.json({ member: toMemberDto(existing, true), notification })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  async function deleteMember(req, res) {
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
      const deletedTeamId = deleted.team?.toString() || null
      await notifyAdminChange(req, {
        title: 'Member Removed',
        message: `${deleted.fullName} (${deleted.email}) was removed by ${actor}.`,
        type: 'member_deleted',
        targetName: deleted.fullName,
        audience: deletedTeamId ? 'team' : 'admins',
        teamId: deletedTeamId,
        deletedId: req.params.id,
      })
      res.json({ deleted: true, id: req.params.id })
    } catch (err) {
      res.status(400).json({ message: err.message })
    }
  }

  return {
    getMembers,
    getPendingSignins,
    approveMember,
    rejectMember,
    createMember,
    updateMember,
    reportMember,
    toggleMemberActivation,
    unlockMember,
    deleteMember,
  }
}
