import { Router } from 'express'
import { createTasksController } from '../controllers/tasksController.js'
import { requireAdmin, requireAuth } from '../middlewares/auth.js'

export function createTasksRouter(getIO) {
  const router = Router()
  const { getTasks, createTask, updateTask, deleteTask } = createTasksController(getIO)

  router.get('/', requireAuth, getTasks)
  router.post('/', requireAuth, requireAdmin, createTask)
  router.put('/:id', requireAuth, updateTask)
  router.delete('/:id', requireAuth, requireAdmin, deleteTask)

  return router
}
