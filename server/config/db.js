import mongoose from 'mongoose'
import logger from './logger.js'

export async function connectDB(uri) {
  try {
    await mongoose.connect(uri)
    logger.info(`Connected to MongoDB at ${uri}`)
  } catch (err) {
    logger.error(`MongoDB connection error: ${err.message}`)
    process.exit(1)
  }
}
