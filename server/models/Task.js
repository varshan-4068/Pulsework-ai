import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    status: { type: String, enum: ['Open', 'In Progress', 'Completed'], default: 'Open' },
    assignee: { type: String, required: true, trim: true },
    dueDate: { type: String, required: true },
  },
  { timestamps: true },
)

export default mongoose.model('Task', taskSchema)
