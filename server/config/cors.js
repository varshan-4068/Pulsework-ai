import cors from 'cors'
import { securityHeaders } from '../middlewares/security.js'

export function configureCorsAndSecurity(app, clientOrigin) {
  app.disable('x-powered-by')
  app.use(securityHeaders)
  app.use(cors({ origin: clientOrigin, credentials: true }))
}
