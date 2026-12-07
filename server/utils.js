export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function toDto(doc) {
  const obj = doc.toObject()
  obj.id = obj._id.toString()
  delete obj._id
  delete obj.__v
  return obj
}

export function toAuthUser(doc) {
  const isAdmin = Boolean(doc.isAdmin)
  return {
    id: doc._id.toString(),
    fullName: doc.fullName,
    email: doc.email,
    isAdmin,
    isActive: doc.isActive !== false,
    role: doc.role || (isAdmin ? 'Admin' : 'Member'),
    status: doc.status || 'Active',
  }
}

export function toMemberDto(userDoc, includeAdmin = false) {
  const isAdmin = Boolean(userDoc.isAdmin)
  const dto = {
    id: userDoc._id.toString(),
    name: userDoc.fullName,
    email: userDoc.email,
    role: userDoc.role || (isAdmin ? 'Admin' : 'Member'),
    status: userDoc.status || 'Active',
    isActive: userDoc.isActive !== false,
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
