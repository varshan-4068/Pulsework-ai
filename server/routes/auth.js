import { Router } from 'express'
import { createAuthController } from '../controllers/authController.js'
import { requireAuth } from '../middlewares/auth.js'
import { loginRateLimiter, registerRateLimiter } from '../middlewares/rateLimit.js'

export function createAuthRouter(getIO) {
  const router = Router()
  const { register, login, getMe } = createAuthController(getIO)

  router.post('/register', registerRateLimiter, register)
  router.post('/login', loginRateLimiter, login)
  router.get('/me', requireAuth, getMe)

  return router
}
