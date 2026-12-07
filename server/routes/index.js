import { Router } from 'express'
import mongoose from 'mongoose'
import aiRoutes from './ai.js'
import { createAuthRouter } from './auth.js'
import { createFilesRouter } from './files.js'
import { createMembersRouter } from './members.js'
import notificationRoutes from './notifications.js'
import { createTasksRouter } from './tasks.js'
import { createTeamsRouter } from './teams.js'

export function createRoutes(getIO) {
  const router = Router()

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      dbState: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    })
  })

  router.use('/auth', createAuthRouter(getIO))
  router.use('/teams', createTeamsRouter(getIO))
  router.use('/tasks', createTasksRouter(getIO))
  router.use('/members', createMembersRouter(getIO))
  router.use('/files', createFilesRouter(getIO))
  router.use('/notifications', notificationRoutes)
  router.use('/ai', aiRoutes)

  return router
}
