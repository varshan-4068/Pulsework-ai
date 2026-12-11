export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function extractTeamInfo(teamField) {
  if (!teamField) return { teamId: null, teamName: '' }
  if (typeof teamField === 'object' && teamField._id) {
    return {
      teamId: teamField._id.toString(),
      teamName: teamField.name || '',
    }
  }
  return {
    teamId: teamField.toString(),
    teamName: '',
  }
}

export function toDto(doc) {
  const obj = doc.toObject()
  obj.id = obj._id.toString()
  delete obj._id
  delete obj.__v
  if ('team' in obj) {
    const { teamId, teamName } = extractTeamInfo(obj.team)
    obj.teamId = teamId
    obj.teamName = teamName
    delete obj.team
  }
  return obj
}

export function isAdminTeamName(teamName) {
  return (
    typeof teamName === 'string' &&
    /^admin(?:s|\s+team|istrator|istrators)?$/i.test(teamName.trim())
  )
}

export function resolveIsAdmin(userDoc) {
  if (!userDoc) return false
  const { teamName } = extractTeamInfo(userDoc.team)
  return Boolean(userDoc.isAdmin || isAdminTeamName(teamName) || isAdminEmail(userDoc.email || ''))
}

export function resolveRole(role, isAdmin) {
  if (isAdmin && (!role || role === 'Member')) return 'Admin'
  return role || (isAdmin ? 'Admin' : 'Member')
}

export function toAuthUser(doc) {
  const isAdmin = resolveIsAdmin(doc)
  const { teamId, teamName } = extractTeamInfo(doc.team)
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    email: doc.email,
    isAdmin,
    isActive: doc.isActive !== false,
    isLocked: Boolean(doc.isLocked),
    approvalStatus: doc.approvalStatus || 'approved',
    teamId,
    teamName,
    role: resolveRole(doc.role, isAdmin),
    status: doc.status || 'Active',
  }
}

export function toMemberDto(userDoc, includeAdmin = false) {
  const isAdmin = resolveIsAdmin(userDoc)
  const { teamId, teamName } = extractTeamInfo(userDoc.team)
  const dto = {
    id: userDoc._id.toString(),
    name: userDoc.fullName,
    email: userDoc.email,
    role: resolveRole(userDoc.role, isAdmin),
    status: userDoc.status || 'Active',
    isActive: userDoc.isActive !== false,
    isLocked: Boolean(userDoc.isLocked),
    lockedAt: userDoc.lockedAt || null,
    approvalStatus: userDoc.approvalStatus || 'approved',
    teamId,
    teamName,
    deactivatedAt: userDoc.deactivatedAt || null,
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt,
  }
  if (includeAdmin) {
    dto.isAdmin = isAdmin
    dto.reported = Boolean(userDoc.reported)
    dto.reportReason = userDoc.reportReason || ''
    dto.reportedAt = userDoc.reportedAt || null
  }
  return dto
}

export function toNotificationDto(doc, userId) {
  const obj = toDto(doc)
  const readBy = Array.isArray(obj.readBy) ? obj.readBy : []
  obj.read = readBy.includes(userId)
  delete obj.readBy
  delete obj.dismissedBy
  return obj
}

export function isAdminEmail(email) {
  const configured = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  return Boolean(configured && configured === email.toLowerCase())
}

export async function emitNotification(
  NotificationModel,
  getIO,
  { title, message, type = 'info', actorName = 'System', targetName = '', audience = 'admins', teamId = null },
) {
  const effectiveAudience = audience === 'team' && teamId ? 'team' : 'admins'
  const doc = await NotificationModel.create({
    title,
    message,
    type,
    audience: effectiveAudience,
    team: teamId || null,
    actorName,
    targetName,
    readBy: [],
    dismissedBy: [],
  })
  const notification = toDto(doc)
  notification.read = false

  const io = typeof getIO === 'function' ? getIO() : null
  if (io) {
    if (effectiveAudience === 'team' && teamId) {
      io.to('admins').to(`team:${teamId}`).emit('workspace:notification', notification)
    } else {
      io.to('admins').emit('workspace:notification', notification)
    }
  }
  return notification
}
