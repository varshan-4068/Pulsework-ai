import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  BrandLogo,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Input,
  Label,
  PasswordStrength,
} from '@/components/UI'
import api, { getApiErrorMessage, useAuthRateLimit, validatePassword } from '@/helpers'

function LoginPage({ onAuthSuccess }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const navigate = useNavigate()

  const {
    isRateLimited,
    formattedRemaining,
    recordFailure,
    recordRateLimitResponse,
    resetAttempts,
  } = useAuthRateLimit('pw-rate-limit-login')

  async function handleSubmit(event) {
    event.preventDefault()
    if (isRateLimited) return

    const nextErrors = {}
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address'
    }
    const passwordErr = validatePassword(password)
    if (passwordErr) {
      nextErrors.password = passwordErr
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setErrorMessage('')
    setMessage('')
    setIsSubmitting(true)
    try {
      const res = await api.post('/auth/login', { email, password })
      resetAttempts()
      onAuthSuccess(res.data.token, res.data.user)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error?.response?.status === 429) {
        recordRateLimitResponse(error)
      } else {
        recordFailure()
      }
      setErrorMessage(getApiErrorMessage(error, 'Unable to sign in'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleForgotPassword(event) {
    event.preventDefault()
    setErrorMessage('')
    setMessage('Contact your workspace administrator to reset your password.')
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[image:var(--pw-bg-gradient)] px-4 py-12 sm:px-6">
      <div className="mb-6">
        <BrandLogo />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>
            Enter your email and password to continue.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isRateLimited && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 px-3 py-2.5 text-sm text-[var(--pw-warning)]"
              >
                Too many login attempts. Please try again in {formattedRemaining}.
              </div>
            )}

            {errorMessage && !isRateLimited && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-3 py-2.5 text-sm text-[var(--pw-danger)]"
              >
                {errorMessage}
              </div>
            )}

            {message && (
              <div
                role="status"
                className="rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-3 py-2.5 text-sm text-[var(--pw-text)]"
              >
                {message}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && (
                <p className="text-xs font-medium text-[var(--pw-danger)]">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <a
                  href="#forgot-password"
                  onClick={handleForgotPassword}
                  className="text-xs font-medium text-[var(--pw-primary)] hover:underline"
                >
                  Forgot Password?
                </a>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isRateLimited || isSubmitting}
                aria-invalid={Boolean(errors.password)}
              />
              <PasswordStrength password={password} />
              {errors.password && (
                <p className="text-xs font-medium text-[var(--pw-danger)]">
                  {errors.password}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isSubmitting || isRateLimited}
            >
              {isRateLimited
                ? `Locked (${formattedRemaining})`
                : isSubmitting
                  ? 'Signing in...'
                  : 'Login'}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="justify-center border-t border-[var(--pw-border)] pt-5">
          <p className="text-sm text-[var(--pw-muted)]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[var(--pw-primary)] hover:underline">
              Register
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

export default LoginPage
