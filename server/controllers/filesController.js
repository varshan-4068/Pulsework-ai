import mongoose from 'mongoose'
import { cloudinary, hasCloudConfig, uploadToCloud } from '../config/cloudinary.js'
import { eventLogger } from '../config/logger.js'
import { File, Notification, Team } from '../models.js'
import { emitNotification, toDto } from '../utils.js'

export function createFilesController(getIO) {
  async function getFiles(req, res) {
  try {
    const isAdmin = Boolean(req.user?.isAdmin)
    if (!isAdmin && !req.user?.teamId) {
      return res.json([])
    }
    const filter = isAdmin ? {} : { team: req.user.teamId }
    const files = await File.find(filter).populate('team', 'name').sort({ createdAt: -1 })
    res.json(files.map(toDto))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

  async function uploadFile(req, res) {
  try {
    if (!hasCloudConfig()) {
      return res.status(500).json({ message: 'Cloudinary credentials missing in server/.env' })
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Please select a file' })
    }

    const isAdmin = Boolean(req.user?.isAdmin)
    const targetTeamId = isAdmin
      ? (typeof req.body?.teamId === 'string' ? req.body.teamId.trim() : '')
      : req.user?.teamId

    if (!targetTeamId || !mongoose.isValidObjectId(targetTeamId)) {
      return res.status(isAdmin ? 400 : 403).json({
        message: isAdmin
          ? 'Please select a valid team for this file'
          : 'You must be assigned to a team to upload files',
      })
    }

    const teamDoc = await Team.findById(targetTeamId)
    if (!teamDoc) {
      return res.status(404).json({ message: 'Selected team not found' })
    }

    const originalName = req.file.originalname.trim()
    const escapedName = originalName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const duplicate = await File.findOne({
      team: teamDoc._id,
      originalName: { $regex: `^${escapedName}$`, $options: 'i' },
    })
    if (duplicate) {
      return res.status(409).json({
        message: `A file named "${originalName}" already exists in ${teamDoc.name}. Files must be unique per team.`,
      })
    }

    const result = await uploadToCloud(
      req.file.buffer,
      originalName,
      `pulseworks-ai/team-${teamDoc._id.toString()}`,
    )
    const uploadedBy =
      typeof req.body?.uploadedBy === 'string' && req.body.uploadedBy.trim()
        ? req.body.uploadedBy.trim()
        : req.user?.fullName || req.user?.email || 'workspace'

    const saved = await File.create({
      originalName,
      url: result.secure_url,
      publicId: result.public_id,
      format: result.format || '',
      resourceType: result.resource_type || 'auto',
      bytes: result.bytes || req.file.size || 0,
      uploadedBy,
      team: teamDoc._id,
    })
    await saved.populate('team', 'name')

    const actorName = req.user?.fullName || req.user?.email || uploadedBy
    await emitNotification(Notification, getIO, {
      title: 'File Uploaded',
      message: `${actorName} uploaded "${saved.originalName}" to ${teamDoc.name}.`,
      type: 'file_uploaded',
      actorName,
      targetName: saved.originalName,
      audience: isAdmin ? 'team' : 'admins',
      teamId: teamDoc._id.toString(),
    })

    res.status(201).json(toDto(saved))
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        message: 'A file with this name already exists in this team.',
      })
    }
    if (err?.http_code === 413 || /file size too large|payload too large/i.test(err?.message || '')) {
      return res.status(413).json({
        message: 'File size limit exceeded. Maximum allowed file size is 10 MB.',
      })
    }
    eventLogger.error(`File upload error: ${err.message}`)
    res.status(500).json({ message: 'Failed to upload file' })
  }
}

  async function getFileById(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid file ID' })
    }
    const file = await File.findById(req.params.id).populate('team', 'name')
    if (!file) return res.status(404).json({ message: 'File not found' })

    const isAdmin = Boolean(req.user?.isAdmin)
    if (!isAdmin && (!req.user?.teamId || file.team?._id?.toString() !== req.user.teamId)) {
      return res.status(403).json({ message: 'You can only access files belonging to your own team' })
    }

    res.json(toDto(file))
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

  async function deleteFile(req, res) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid file ID' })
    }
    const file = await File.findById(req.params.id)
    if (!file) return res.status(404).json({ message: 'File not found' })

    const isAdmin = Boolean(req.user?.isAdmin)
    if (!isAdmin && (!req.user?.teamId || file.team?.toString() !== req.user.teamId)) {
      return res.status(403).json({ message: 'You can only delete files belonging to your own team' })
    }

    if (hasCloudConfig() && file.publicId) {
      await cloudinary.uploader.destroy(file.publicId, { resource_type: file.resourceType || 'image' })
    }
    await File.findByIdAndDelete(req.params.id)

    const actorName = req.user?.fullName || req.user?.email || 'User'
    const fileTeamId = file.team?.toString() || null
    await emitNotification(Notification, getIO, {
      title: 'File Deleted',
      message: `${actorName} deleted file "${file.originalName}".`,
      type: 'file_deleted',
      actorName,
      targetName: file.originalName,
      audience: isAdmin && fileTeamId ? 'team' : 'admins',
      teamId: fileTeamId,
    })

    res.json({ deleted: true, id: req.params.id })
  } catch (err) {
    eventLogger.error(`File delete error: ${err.message}`)
    res.status(500).json({ message: 'Failed to delete file' })
  }
}

  return { getFiles, getFileById, uploadFile, deleteFile }
}
