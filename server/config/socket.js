import { Server } from 'socket.io'
import { User } from '../models.js'
import { verifyToken } from './auth.js'

export function initSocket(server, clientOrigin) {
  const io = new Server(server, {
    cors: { origin: clientOrigin, credentials: true },
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || ''
      if (!token) return next(new Error('Authentication required'))

      const payload = verifyToken(token)
      const dbUser = await User.findById(payload.id).select('email fullName isAdmin isActive')
      if (!dbUser || dbUser.isActive === false) {
        return next(new Error('Unauthorized'))
      }

      socket.user = {
        id: dbUser._id.toString(),
        email: dbUser.email,
        fullName: dbUser.fullName,
        isAdmin: Boolean(dbUser.isAdmin),
      }
      return next()
    } catch {
      return next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    socket.join('workspace')
    socket.join(`user:${socket.user.id}`)
  })

  return io
}
