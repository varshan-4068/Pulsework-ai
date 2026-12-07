import { Router } from 'express'
import { askAI } from '../controllers/aiController.js'
import { requireAuth } from '../middlewares/auth.js'
import { aiRateLimiter } from '../middlewares/rateLimit.js'

const router = Router()

router.post('/', requireAuth, aiRateLimiter, askAI)

export default router
