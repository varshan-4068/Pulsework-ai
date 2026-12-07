import { Router } from 'express'
import mongoose from 'mongoose'
import aiRoutes from './ai.js'
import authRoutes from './auth.js'
import fileRoutes from './files.js'
import { createMembersRouter } from './members.js'
import notificationRoutes from './notifications.js'
import taskRoutes from './tasks.js'

export function createRoutes(getIO) {
  const router = Router()

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    })
  })

  router.use('/auth', authRoutes)
  router.use('/tasks', taskRoutes)
  router.use('/members', createMembersRouter(getIO))
  router.use('/files', fileRoutes)
  router.use('/notifications', notificationRoutes)
  router.use('/ai', aiRoutes)

  return router
}
