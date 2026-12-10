import { Router } from 'express'
import { createMembersController } from '../controllers/membersController.js'
import { requireAdmin, requireAuth } from '../middlewares/auth.js'

export function createMembersRouter(getIO) {
  const router = Router()
  const {
    getMembers,
    getPendingSignins,
    approveMember,
    rejectMember,
    createMember,
    updateMember,
    reportMember,
    toggleMemberActivation,
    unlockMember,
    deleteMember,
  } = createMembersController(getIO)

  router.get('/', requireAuth, getMembers)
  router.get('/pending', requireAuth, requireAdmin, getPendingSignins)
  router.post('/', requireAuth, createMember)
  router.post('/:id/approve', requireAuth, requireAdmin, approveMember)
  router.post('/:id/reject', requireAuth, requireAdmin, rejectMember)
  router.put('/:id', requireAuth, requireAdmin, updateMember)
  router.post('/:id/report', requireAuth, requireAdmin, reportMember)
  router.patch('/:id/activation', requireAuth, requireAdmin, toggleMemberActivation)
  router.post('/:id/unlock', requireAuth, requireAdmin, unlockMember)
  router.delete('/:id', requireAuth, requireAdmin, deleteMember)

  return router
}
