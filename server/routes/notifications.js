import { Router } from 'express'
import {
  clearNotifications,
  getNotifications,
  markAllAsRead,
  markAsRead,
} from '../controllers/notificationsController.js'
import { requireAuth } from '../middlewares/auth.js'

const router = Router()

router.get('/', requireAuth, getNotifications)
router.patch('/:id/read', requireAuth, markAsRead)
router.post('/read-all', requireAuth, markAllAsRead)
router.post('/clear', requireAuth, clearNotifications)

export default router
