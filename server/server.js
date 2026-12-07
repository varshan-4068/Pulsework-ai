import './config/env.js'
import http from 'node:http'
import express from 'express'
import { configureCorsAndSecurity } from './config/cors.js'
import { connectDB } from './config/db.js'
import { initSocket } from './config/socket.js'
import { ensureDefaultAdmin } from './routes/auth.js'
import { createRoutes } from './routes/index.js'

const PORT = process.env.PORT || 5000
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/pulseworks_ai'

const app = express()
const server = http.createServer(app)
const io = initSocket(server, CLIENT_ORIGIN)

configureCorsAndSecurity(app, CLIENT_ORIGIN)
app.use(express.json({ limit: '100kb' }))
app.use('/api', createRoutes(() => io))

await connectDB(MONGO_URI)
await ensureDefaultAdmin()
server.listen(PORT, () => console.log(`PulseWorks-AI HTTP + Socket.IO on http://localhost:${PORT}`))
