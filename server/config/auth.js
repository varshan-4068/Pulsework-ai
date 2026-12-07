import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET?.trim()
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in server/.env')
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] })
}

export function signToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isAdmin: Boolean(user.isAdmin),
    },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '7d' },
  )
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters'
  if (password.length > 128) return 'Password must be 128 characters or less'
  if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter'
  if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter'
  if (!/[0-9]/.test(password)) return 'Password must include a number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include a special character'
  return ''
}
