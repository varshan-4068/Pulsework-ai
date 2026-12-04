import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import cors from 'cors'
import express from 'express'

dotenv.config({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.env') })

const { connectDB } = await import('./config/db.js')
const { ensureDefaultAdmin } = await import('./routes/auth.js')
const { default: routes } = await import('./routes/index.js')

const PORT = process.env.PORT || 5000
const app = express()

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https://res.cloudinary.com data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ')

app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP_HEADER)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  next()
})
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '100kb' }))
app.use('/api', routes)

connectDB()
  .then(async (uri) => {
    console.log(`Connected to MongoDB at ${uri}`)
    await ensureDefaultAdmin()
    app.listen(PORT, () => console.log(`PulseWorks-AI API on http://localhost:${PORT}`))
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message)
    process.exit(1)
  })
