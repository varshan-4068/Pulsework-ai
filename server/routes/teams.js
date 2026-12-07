import { Router } from 'express'
import { createTeamsController } from '../controllers/teamsController.js'
import { requireAdmin, requireAuth } from '../middlewares/auth.js'

export function createTeamsRouter(getIO) {
  const router = Router()
  const { createTeam, deleteTeam, getTeams, updateTeam } = createTeamsController(getIO)

  router.get('/', requireAuth, getTeams)
  router.post('/', requireAuth, requireAdmin, createTeam)
  router.put('/:id', requireAuth, requireAdmin, updateTeam)
  router.delete('/:id', requireAuth, requireAdmin, deleteTeam)

  return router
}
