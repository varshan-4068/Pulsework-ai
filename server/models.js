import mongoose from 'mongoose'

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
      deactivatedAt: { type: Date, default: null },
      isAdmin: { type: Boolean, default: false },
      lastLoginAt: { type: Date, default: Date.now },
      reported: { type: Boolean, default: false },
      reportReason: { type: String, default: '', trim: true },
      reportedAt: { type: Date, default: null },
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
    },
    { timestamps: true },
  ),
)

export const File = mongoose.model(
  'File',
  new mongoose.Schema(
    {
      originalName: { type: String, required: true, trim: true },
      url: { type: String, required: true },
      publicId: { type: String, required: true },
      format: { type: String, default: '' },
      resourceType: { type: String, default: 'auto' },
      bytes: { type: Number, default: 0 },
      uploadedBy: { type: String, default: 'workspace' },
    },
    { timestamps: true },
  ),
)

export const Notification = mongoose.model(
  'Notification',
  new mongoose.Schema(
    {
      title: { type: String, required: true, trim: true },
      message: { type: String, required: true, trim: true },
      type: {
        type: String,
        enum: ['account_activated', 'account_deactivated', 'info'],
        default: 'info',
      },
      actorName: { type: String, default: 'Admin', trim: true },
      targetName: { type: String, default: '', trim: true },
      readBy: [{ type: String }],
      dismissedBy: [{ type: String }],
    },
    { timestamps: true },
  ),
)
