import mongoose from 'mongoose'

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/pulseworks_ai'

export async function connectDB() {
  await mongoose.connect(MONGO_URI)
  return MONGO_URI
}

export const dbStatus = () => (mongoose.connection.readyState === 1 ? 'connected' : 'disconnected')
