import './config/env.js'
import http from 'node:http'
import express from 'express'
import { configureCorsAndSecurity } from './config/cors.js'
import { connectDB } from './config/db.js'
import logger, { eventLogger } from './config/logger.js'
import { initSocket } from './config/socket.js'
import { ensureDefaultAdmin } from './controllers/authController.js'
import { ensureExistingMembersHaveTeam } from './controllers/teamsController.js'
import { requestLogger } from './middlewares/requestLogger.js'
import { createRoutes } from './routes/index.js'

const PORT = process.env.PORT || 5000
const CLIENT_ORIGINS = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/pulseworks_ai'

const app = express()
app.set('trust proxy', 1)
const server = http.createServer(app)
const io = initSocket(server, CLIENT_ORIGINS)

configureCorsAndSecurity(app, CLIENT_ORIGINS)
app.use(express.json({ limit: '100kb' }))
app.use(requestLogger)
app.use('/api', createRoutes(() => io))

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({ message: 'Request payload is too large.' })
  }
  const status = err?.status || err?.statusCode || 500
  if (status >= 500) {
    eventLogger.error(err)
  }
  res.status(status).json({ message: err?.message || 'Internal server error' })
})

await connectDB(MONGO_URI)
await ensureDefaultAdmin()
await ensureExistingMembersHaveTeam()
server.listen(PORT, () => logger.info(`PulseWorks-AI HTTP + Socket.IO on http://localhost:${PORT}`))
