import { Server } from 'socket.io'
import { User } from '../models.js'
import { resolveIsAdmin } from '../utils.js'
import { verifyToken } from './auth.js'
import { socketLogger } from './logger.js'

export function initSocket(server, clientOrigin) {
  const io = new Server(server, {
    cors: { origin: clientOrigin, credentials: true },
  })

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || ''
      if (!token) {
        socketLogger.warn(`Socket auth failed (missing token): socketId=${socket.id}`)
        return next(new Error('Authentication required'))
      }

      const payload = verifyToken(token)
      const dbUser = await User.findById(payload.id)
        .select('email fullName isAdmin isActive approvalStatus team')
        .populate('team', 'name')
      if (
        !dbUser ||
        dbUser.isActive === false ||
        dbUser.approvalStatus === 'pending' ||
        dbUser.approvalStatus === 'rejected'
      ) {
        socketLogger.warn(`Socket auth failed (unauthorized user): userId=${payload.id} socketId=${socket.id}`)
        return next(new Error('Unauthorized'))
      }

      socket.user = {
        id: dbUser._id.toString(),
        email: dbUser.email,
        fullName: dbUser.fullName,
        isAdmin: resolveIsAdmin(dbUser),
        teamId: dbUser.team?._id?.toString() || null,
      }
      return next()
    } catch {
      socketLogger.warn(`Socket auth failed (invalid token): socketId=${socket.id}`)
      return next(new Error('Invalid token'))
    }
  })

  io.on('connection', (socket) => {
    socket.join('workspace')
    socket.join(`user:${socket.user.id}`)
    if (socket.user.isAdmin) {
      socket.join('admins')
    }
    if (socket.user.teamId) {
      socket.join(`team:${socket.user.teamId}`)
    }
    socketLogger.info(`Socket connected: email=${socket.user.email} socketId=${socket.id}`)

    socket.on('disconnect', (reason) => {
      socketLogger.info(`Socket disconnected: email=${socket.user.email} socketId=${socket.id} reason=${reason}`)
    })
  })

  return io
}
