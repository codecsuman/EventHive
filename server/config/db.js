import mongoose from 'mongoose'
import { env } from './env.js'

export async function connectDatabase() {
  try {
    await mongoose.connect(env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  } catch {
    throw new Error(`MongoDB connection failed. Check MONGO_URI in .env.${env.APP_ENV} and that MongoDB is running.`)
  }
}
