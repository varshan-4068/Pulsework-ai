import mongoose from 'mongoose'

export const Team = mongoose.model(
  'Team',
  new mongoose.Schema(
    {
      name: { type: String, required: true, unique: true, trim: true },
      description: { type: String, default: '', trim: true },
      createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    { timestamps: true },
  ),
)

export const User = mongoose.model(
  'User',
  new mongoose.Schema(
    {
      fullName: { type: String, required: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      passwordHash: { type: String, required: true },
      role: { type: String, default: 'Member', trim: true },
      status: { type: String, enum: ['Active', 'Away'], default: 'Active' },
      isActive: { type: Boolean, default: true },
      approvalStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'approved',
      },
      team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      deactivatedAt: { type: Date, default: null },
      isAdmin: { type: Boolean, default: false },
      lastLoginAt: { type: Date, default: Date.now },
      reported: { type: Boolean, default: false },
      reportReason: { type: String, default: '', trim: true },
      reportedAt: { type: Date, default: null },
      failedLoginAttempts: { type: Number, default: 0 },
      isLocked: { type: Boolean, default: false },
      lockedAt: { type: Date, default: null },
    },
    { timestamps: true },
  ),
)

export const Task = mongoose.model(
  'Task',
  new mongoose.Schema(
    {
      title: { type: String, required: true, trim: true },
      description: { type: String, required: true, trim: true },
      priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
      status: { type: String, enum: ['Open', 'In Progress', 'Completed'], default: 'Open' },
      assignee: { type: String, required: true, trim: true },
      dueDate: { type: String, required: true },
      team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
    },
    { timestamps: true },
  ),
)

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true, trim: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    format: { type: String, default: '' },
    resourceType: { type: String, default: 'auto' },
    bytes: { type: Number, default: 0 },
    uploadedBy: { type: String, default: 'workspace' },
    team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
  },
  { timestamps: true },
)

fileSchema.index(
  { team: 1, originalName: 1 },
  { unique: true, partialFilterExpression: { team: { $type: 'objectId' } } },
)

export const File = mongoose.model('File', fileSchema)

export const Notification = mongoose.model(
  'Notification',
  new mongoose.Schema(
    {
      title: { type: String, required: true, trim: true },
      message: { type: String, required: true, trim: true },
      type: {
        type: String,
        enum: [
          'account_activated',
          'account_deactivated',
          'account_locked',
          'account_unlocked',
          'signup_request',
          'account_approved',
          'account_rejected',
          'member_updated',
          'member_reported',
          'member_deleted',
          'team_created',
          'team_updated',
          'team_deleted',
          'task_created',
          'task_updated',
          'task_deleted',
          'file_uploaded',
          'file_deleted',
          'info',
        ],
        default: 'info',
      },
      audience: {
        type: String,
        enum: ['admins', 'team'],
        default: 'admins',
      },
      team: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', default: null },
      actorName: { type: String, default: 'Admin', trim: true },
      targetName: { type: String, default: '', trim: true },
      readBy: [{ type: String }],
      dismissedBy: [{ type: String }],
    },
    { timestamps: true },
  ),
)
