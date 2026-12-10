process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-jest'

const { signToken, verifyToken, validatePassword } = await import('../server/config/auth.js')

describe('server/config/auth', () => {
  describe('validatePassword', () => {
    test('rejects weak or invalid passwords', () => {
      expect(validatePassword(null)).toBe('Password must be at least 8 characters')
      expect(validatePassword('Short1!')).toBe('Password must be at least 8 characters')
      expect(validatePassword('A'.repeat(129))).toBe('Password must be 128 characters or less')
      expect(validatePassword('lowercase1!')).toBe('Password must include an uppercase letter')
      expect(validatePassword('UPPERCASE1!')).toBe('Password must include a lowercase letter')
      expect(validatePassword('NoNumbers!!')).toBe('Password must include a number')
      expect(validatePassword('NoSpecial123')).toBe('Password must include a special character')
    })

    test('accepts a strong password', () => {
      expect(validatePassword('StrongPass1!')).toBe('')
    })
  })

  describe('signToken and verifyToken', () => {
    test('signs and verifies a JWT payload', () => {
      const token = signToken({
        id: 'user-42',
        email: 'dev@pulsework.ai',
        fullName: 'Dev User',
        isAdmin: true,
      })

      const decoded = verifyToken(token)
      expect(decoded.id).toBe('user-42')
      expect(decoded.email).toBe('dev@pulsework.ai')
      expect(decoded.fullName).toBe('Dev User')
      expect(decoded.isAdmin).toBe(true)
    })

    test('throws on invalid token', () => {
      expect(() => verifyToken('invalid.token.value')).toThrow()
    })
  })
})
