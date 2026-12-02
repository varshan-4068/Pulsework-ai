import mongoose from 'mongoose'

const memberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    status: { type: String, enum: ['Active', 'Away'], default: 'Active' },
  },
  { timestamps: true },
)

export default mongoose.model('Member', memberSchema)
