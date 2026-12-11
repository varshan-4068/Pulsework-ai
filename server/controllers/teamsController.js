import mongoose from 'mongoose'
import logger from '../config/logger.js'
import { File, Notification, Task, Team, User } from '../models.js'
import { emitNotification, isAdminTeamName, toDto } from '../utils.js'

export function createTeamsController(getIO) {
  async function getTeams(req, res) {
  try {
    const isAdmin = Boolean(req.user?.isAdmin)
    if (!isAdmin && !req.user?.teamId) {
      return res.json([])
    }
    const filter = isAdmin ? {} : { _id: req.user.teamId }
    const teams = await Team.find(filter).sort({ name: 1 })
    const teamIds = teams.map((t) => t._id)

    const [memberCounts, taskCounts, fileCounts] = await Promise.all([
      User.aggregate([
        { $match: { team: { $in: teamIds }, approvalStatus: { $nin: ['pending', 'rejected'] } } },
        { $group: { _id: '$team', count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { team: { $in: teamIds } } },
        { $group: { _id: '$team', count: { $sum: 1 } } },
      ]),
      File.aggregate([
        { $match: { team: { $in: teamIds } } },
        { $group: { _id: '$team', count: { $sum: 1 } } },
      ]),
    ])

    const membersMap = new Map(memberCounts.map((r) => [r._id.toString(), r.count]))
    const tasksMap = new Map(taskCounts.map((r) => [r._id.toString(), r.count]))
    const filesMap = new Map(fileCounts.map((r) => [r._id.toString(), r.count]))

    res.json(
      teams.map((team) => {
        const dto = toDto(team)
        dto.memberCount = membersMap.get(dto.id) || 0
        dto.taskCount = tasksMap.get(dto.id) || 0
        dto.fileCount = filesMap.get(dto.id) || 0
        return dto
      }),
    )
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

  async function createTeam(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const description = typeof req.body?.description === 'string' ? req.body.description.trim() : ''
    if (name.length < 2 || name.length > 60) {
      return res.status(400).json({ message: 'Team name must be 2 to 60 characters' })
    }
    const created = await Team.create({
      name,
      description,
      createdBy: req.user.id,
    })
    const dto = toDto(created)
    dto.memberCount = 0
    dto.taskCount = 0
    dto.fileCount = 0

    const actorName = req.user.fullName || req.user.email || 'Admin'
    await emitNotification(Notification, getIO, {
      title: 'Team Created',
      message: `${actorName} created team "${created.name}".`,
      type: 'team_created',
      actorName,
      targetName: created.name,
      audience: 'admins',
    })

    res.status(201).json(dto)
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'A team with this name already exists' })
    }
    res.status(400).json({ message: err.message })
  }
}

  async function updateTeam(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid team ID' })
    }
    const updates = {}
    if (typeof req.body?.name === 'string') {
      const name = req.body.name.trim()
      if (name.length < 2 || name.length > 60) {
        return res.status(400).json({ message: 'Team name must be 2 to 60 characters' })
      }
      const existingTeam = await Team.findById(req.params.id)
      if (!existingTeam) return res.status(404).json({ message: 'Team not found' })
      if (isAdminTeamName(existingTeam.name) && !isAdminTeamName(name)) {
        return res.status(400).json({ message: 'The Admin team cannot be renamed' })
      }
      updates.name = name
    }
    if (typeof req.body?.description === 'string') {
      updates.description = req.body.description.trim()
    }
    const updated = await Team.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
    if (!updated) return res.status(404).json({ message: 'Team not found' })

    const actorName = req.user.fullName || req.user.email || 'Admin'
    await emitNotification(Notification, getIO, {
      title: 'Team Updated',
      message: `${actorName} updated team "${updated.name}".`,
      type: 'team_updated',
      actorName,
      targetName: updated.name,
      audience: 'team',
      teamId: updated._id.toString(),
    })

    res.json(toDto(updated))
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: 'A team with this name already exists' })
    }
    res.status(400).json({ message: err.message })
  }
}

  async function deleteTeam(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid team ID' })
    }
    const team = await Team.findById(req.params.id)
    if (!team) return res.status(404).json({ message: 'Team not found' })
    if (isAdminTeamName(team.name)) {
      return res.status(400).json({ message: 'The Admin team cannot be deleted' })
    }

    const [memberCount, taskCount, fileCount] = await Promise.all([
      User.countDocuments({ team: team._id }),
      Task.countDocuments({ team: team._id }),
      File.countDocuments({ team: team._id }),
    ])
    if (memberCount > 0 || taskCount > 0 || fileCount > 0) {
      return res.status(409).json({
        message: 'Reassign or remove all members, tasks, and files from this team before deleting it',
      })
    }

    await Team.findByIdAndDelete(req.params.id)

    const actorName = req.user.fullName || req.user.email || 'Admin'
    await emitNotification(Notification, getIO, {
      title: 'Team Deleted',
      message: `${actorName} deleted team "${team.name}".`,
      type: 'team_deleted',
      actorName,
      targetName: team.name,
      audience: 'admins',
    })

    res.json({ deleted: true, id: req.params.id })
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

  return { getTeams, createTeam, updateTeam, deleteTeam }
}

export async function ensureExistingMembersHaveTeam() {
  const adminTeams = await Team.find({
    name: { $regex: /^admin(?:s|\s+team|istrator|istrators)?$/i },
  }).sort({ createdAt: 1 })
  let adminTeam = adminTeams[0] || null
  if (!adminTeam) {
    adminTeam = await Team.create({
      name: 'Admin',
      description: 'Workspace administrators team',
    })
  }
  const adminTeamIds = adminTeams.length > 0 ? adminTeams.map((t) => t._id) : [adminTeam._id]

  const adminResult = await User.updateMany(
    { isAdmin: true, team: { $nin: adminTeamIds } },
    { $set: { team: adminTeam._id } },
  )

  const adminPromoteResult = await User.updateMany(
    {
      team: { $in: adminTeamIds },
      approvalStatus: { $nin: ['pending', 'rejected'] },
      isAdmin: { $ne: true },
    },
    { $set: { isAdmin: true } },
  )

  await User.updateMany(
    {
      team: { $in: adminTeamIds },
      approvalStatus: { $nin: ['pending', 'rejected'] },
      $or: [{ role: 'Member' }, { role: '' }, { role: null }, { role: { $exists: false } }],
    },
    { $set: { role: 'Admin' } },
  )

  const unassignedFilter = {
    isAdmin: { $ne: true },
    approvalStatus: { $nin: ['pending', 'rejected'] },
    $or: [{ team: null }, { team: { $exists: false } }],
  }

  const unassignedCount = await User.countDocuments(unassignedFilter)
  let memberUpdatedCount = 0
  let memberTeamName = null

  if (unassignedCount > 0) {
    let targetTeam = await Team.findOne({ name: { $ne: 'Admin' } }).sort({ createdAt: 1 })
    if (!targetTeam) {
      targetTeam = await Team.create({
        name: 'General',
        description: 'Default team for existing workspace members',
      })
    }

    const result = await User.updateMany(unassignedFilter, {
      $set: { team: targetTeam._id },
    })
    memberUpdatedCount = result.modifiedCount
    memberTeamName = targetTeam.name

    if (result.modifiedCount > 0) {
      logger.info(`Assigned ${result.modifiedCount} existing member(s) to team "${targetTeam.name}"`)
    }
  }

  if (adminResult.modifiedCount > 0 || adminPromoteResult.modifiedCount > 0) {
    logger.info(
      `Synced Admin team membership (assigned=${adminResult.modifiedCount}, promoted=${adminPromoteResult.modifiedCount})`,
    )
  }

  return {
    adminUpdatedCount: adminResult.modifiedCount + adminPromoteResult.modifiedCount,
    updatedCount: memberUpdatedCount,
    teamName: memberTeamName,
  }
}
