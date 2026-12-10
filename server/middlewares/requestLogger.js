import { httpLogger } from '../config/logger.js'

export function requestLogger(req, res, next) {
  const start = Date.now()

  res.on('finish', () => {
    const durationMs = Date.now() - start
    const user = req.user?.email || 'anonymous'
    const message = `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms user=${user} ip=${req.ip}`

    if (res.statusCode >= 500) {
      httpLogger.error(message)
    } else if (res.statusCode >= 400) {
      httpLogger.warn(message)
    } else {
      httpLogger.info(message)
    }
  })

  next()
}
