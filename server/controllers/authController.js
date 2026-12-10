import bcrypt from 'bcrypt'
import { signToken, validatePassword } from '../config/auth.js'
import logger, { authLogger } from '../config/logger.js'
import { Notification, Team, User } from '../models.js'
import { EMAIL_RE, emitNotification, isAdminEmail, toAuthUser, toDto, toMemberDto } from '../utils.js'

const MAX_FAILED_LOGIN_ATTEMPTS = 5

export async function ensureDefaultAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const passwordHashEnv = process.env.ADMIN_PASSWORD_HASH?.trim()
  const passwordEnv = process.env.ADMIN_PASSWORD

  if (!email || (!passwordHashEnv && !passwordEnv)) {
    logger.warn('Admin account not seeded: set ADMIN_EMAIL and ADMIN_PASSWORD_HASH (or ADMIN_PASSWORD) in server/.env')
    return
  }

  await User.updateMany(
    { email: { $ne: email }, isAdmin: true },
    { $set: { isAdmin: false, role: 'Member' } },
  )

  let adminTeam = await Team.findOne({ name: 'Admin' })
  if (!adminTeam) {
    adminTeam = await Team.create({
      name: 'Admin',
      description: 'Workspace administrators team',
    })
  }

  const existing = await User.findOne({ email })
  if (existing) {
    existing.isAdmin = true
    existing.isActive = true
    existing.isLocked = false
    existing.lockedAt = null
    existing.failedLoginAttempts = 0
    existing.approvalStatus = 'approved'
    existing.team = adminTeam._id
    if (passwordHashEnv) existing.passwordHash = passwordHashEnv
    if (!existing.role || existing.role === 'Member') existing.role = 'Admin'
    await existing.save()
    return
  }

  const passwordHash = passwordHashEnv || (await bcrypt.hash(passwordEnv, 10))
  await User.create({
    fullName: 'Workspace Admin',
    email,
    passwordHash,
    isAdmin: true,
    isActive: true,
    approvalStatus: 'approved',
    team: adminTeam._id,
    role: 'Admin',
    status: 'Active',
    lastLoginAt: new Date(),
  })
  logger.info(`Admin account ready: ${email}`)
}

export function createAuthController(getIO) {
  async function register(req, res) {
    try {
      const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName.trim() : ''
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
      const password = typeof req.body?.password === 'string' ? req.body.password : ''

      if (fullName.length < 2 || fullName.length > 100 || !EMAIL_RE.test(email)) {
        return res.status(400).json({ message: 'Provide a valid name and email address' })
      }
      const passwordError = validatePassword(password)
      if (passwordError) {
        return res.status(400).json({ message: passwordError })
      }
      if (isAdminEmail(email)) {
        return res.status(403).json({ message: 'This email is reserved for the workspace admin' })
      }
      if (await User.findOne({ email })) {
        return res.status(409).json({ message: 'Email is already registered' })
      }

      const passwordHash = await bcrypt.hash(password, 10)
      const created = await User.create({
        fullName,
        email,
        passwordHash,
        isAdmin: false,
        isActive: false,
        approvalStatus: 'pending',
        team: null,
        role: 'Member',
        status: 'Active',
        lastLoginAt: null,
      })

      const notificationDoc = await Notification.create({
        title: 'New Sign-in Request',
        message: `${created.fullName} (${created.email}) requested access and needs admin approval and team assignment.`,
        type: 'signup_request',
        actorName: created.fullName,
        targetName: created.fullName,
        readBy: [],
        dismissedBy: [],
      })
      const notification = toDto(notificationDoc)
      notification.read = false

      const io = typeof getIO === 'function' ? getIO() : null
      if (io) {
        io.to('admins').emit('workspace:notification', notification)
        io.to('admins').emit('workspace:signup-request', toMemberDto(created, true))
      }

      authLogger.info(`User registration requested: ${created.email} (${created.fullName}) ip=${req.ip}`)

      res.status(201).json({
        pendingApproval: true,
        message: 'Account request submitted. An administrator must approve your sign-in and assign you to a team before you can log in.',
      })
    } catch (err) {
      authLogger.error(`Register error: ${err.message}`)
      res.status(500).json({ message: 'Unable to create account' })
    }
  }

  async function login(req, res) {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
      const password = typeof req.body?.password === 'string' ? req.body.password : ''
      if (!EMAIL_RE.test(email) || !password || password.length > 128) {
        return res.status(400).json({ message: 'Valid email and password are required' })
      }
      const found = await User.findOne({ email }).populate('team', 'name')
      if (!found) {
        authLogger.warn(`User login failed (invalid credentials): email=${email} ip=${req.ip}`)
        return res.status(401).json({ message: 'Invalid email or password' })
      }
      if (found.isLocked) {
        authLogger.warn(`User login blocked (locked): email=${found.email} ip=${req.ip}`)
        return res.status(423).json({
          locked: true,
          message: 'Your account is locked after multiple incorrect password attempts. Please ask an administrator to unlock it.',
        })
      }
      if (!(await bcrypt.compare(password, found.passwordHash))) {
        const nextAttempts = (found.failedLoginAttempts || 0) + 1
        found.failedLoginAttempts = nextAttempts

        if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
          found.isLocked = true
          found.lockedAt = new Date()
          await found.save()

          await emitNotification(Notification, getIO, {
            title: 'Account Locked',
            message: `${found.fullName} (${found.email}) was locked after ${MAX_FAILED_LOGIN_ATTEMPTS} incorrect password attempts and requires an admin to unlock it.`,
            type: 'account_locked',
            actorName: found.fullName,
            targetName: found.fullName,
            audience: 'admins',
          })

          const io = typeof getIO === 'function' ? getIO() : null
          if (io) {
            io.to('admins').emit('workspace:member-updated', toMemberDto(found, true))
          }

          authLogger.warn(`User account locked after ${MAX_FAILED_LOGIN_ATTEMPTS} failed login attempts: email=${found.email} ip=${req.ip}`)
          return res.status(423).json({
            locked: true,
            message: `Your account has been locked after ${MAX_FAILED_LOGIN_ATTEMPTS} incorrect password attempts. Please ask an administrator to unlock it.`,
          })
        }

        await found.save()
        const remaining = MAX_FAILED_LOGIN_ATTEMPTS - nextAttempts
        authLogger.warn(`User login failed (invalid credentials, ${nextAttempts}/${MAX_FAILED_LOGIN_ATTEMPTS}): email=${email} ip=${req.ip}`)
        return res.status(401).json({
          message: `Invalid email or password. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before account lock.`,
          remainingAttempts: remaining,
        })
      }
      if (found.approvalStatus === 'pending') {
        authLogger.warn(`User login blocked (pending approval): email=${found.email} ip=${req.ip}`)
        return res.status(403).json({
          message: 'Your account is pending admin approval and team assignment.',
        })
      }
      if (found.approvalStatus === 'rejected') {
        authLogger.warn(`User login blocked (rejected): email=${found.email} ip=${req.ip}`)
        return res.status(403).json({
          message: 'Your registration request was declined by an administrator.',
        })
      }
      if (found.isActive === false) {
        authLogger.warn(`User login blocked (deactivated): email=${found.email} ip=${req.ip}`)
        return res.status(403).json({ message: 'Your account has been deactivated. Contact an administrator.' })
      }
      found.failedLoginAttempts = 0
      found.isLocked = false
      found.lockedAt = null
      found.lastLoginAt = new Date()
      found.isAdmin = isAdminEmail(found.email)
      await found.save()
      const user = toAuthUser(found)
      authLogger.info(`User login succeeded: email=${found.email} id=${found._id} admin=${found.isAdmin} ip=${req.ip}`)
      res.json({ token: signToken(user), user })
    } catch (err) {
      authLogger.error(`Login error: ${err.message}`)
      res.status(500).json({ message: 'Unable to sign in' })
    }
  }

  async function getMe(req, res) {
    try {
      const found = await User.findById(req.user.id).populate('team', 'name')
      if (!found) {
        return res.status(401).json({ message: 'User account not found' })
      }
      if (found.approvalStatus === 'pending') {
        return res.status(403).json({ message: 'Your account is pending admin approval and team assignment.' })
      }
      if (found.approvalStatus === 'rejected') {
        return res.status(403).json({ message: 'Your registration request was declined by an administrator.' })
      }
      if (found.isActive === false) {
        return res.status(403).json({ message: 'Your account has been deactivated. Contact an administrator.' })
      }
      if (found.isLocked) {
        return res.status(423).json({ message: 'Your account is locked. Please ask an administrator to unlock it.' })
      }
      res.json({ user: toAuthUser(found) })
    } catch (err) {
      authLogger.error(`Auth me error: ${err.message}`)
      res.status(500).json({ message: 'Unable to verify session' })
    }
  }

  return { register, login, getMe }
}
