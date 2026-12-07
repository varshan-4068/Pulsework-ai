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

function RegisterPage({ onAuthSuccess }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [pendingMessage, setPendingMessage] = useState('')
  const navigate = useNavigate()

  const {
    isRateLimited,
    formattedRemaining,
    recordFailure,
    recordRateLimitResponse,
    resetAttempts,
  } = useAuthRateLimit('pw-rate-limit-register')

  async function handleSubmit(event) {
    event.preventDefault()
    if (isRateLimited) return

    const nextErrors = {}
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name must be at least 2 characters'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address'
    }
    const passwordErr = validatePassword(password)
    if (passwordErr) {
      nextErrors.password = passwordErr
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your password'
    } else if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setErrorMessage('')
    setPendingMessage('')
    setIsSubmitting(true)
    try {
      const res = await api.post('/auth/register', { fullName, email, password })
      resetAttempts()
      if (res.data?.pendingApproval || !res.data?.token) {
        setPendingMessage(
          res.data?.message ||
            'Account request submitted. An administrator must approve your sign-in and assign you to a team before you can log in.',
        )
        setPassword('')
        setConfirmPassword('')
        return
      }
      onAuthSuccess(res.data.token, res.data.user)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      if (error?.response?.status === 429) {
        recordRateLimitResponse(error)
      } else {
        recordFailure()
      }
      setErrorMessage(getApiErrorMessage(error, 'Unable to create account'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[image:var(--pw-bg-gradient)] px-4 py-12 sm:px-6">
      <div className="mb-6">
        <BrandLogo />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Create account</CardTitle>
          <CardDescription>
            Set up your workspace account to get started.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {pendingMessage ? (
            <div className="space-y-4">
              <div
                role="status"
                className="rounded-lg border border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 px-4 py-3 text-sm text-[var(--pw-text)]"
              >
                <p className="font-semibold text-[var(--pw-success)]">Sign-in Request Submitted</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--pw-muted)]">
                  {pendingMessage}
                </p>
              </div>
              <Button className="w-full" size="lg" asChild>
                <Link to="/login">Back to Login</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {isRateLimited && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 px-3 py-2.5 text-sm text-[var(--pw-warning)]"
              >
                Too many registration attempts. Please try again in {formattedRemaining}.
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

            <div className="space-y-2">
              <Label htmlFor="register-fullname">Full Name</Label>
              <Input
                id="register-fullname"
                type="text"
                autoComplete="name"
                placeholder="Alex Morgan"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName && (
                <p className="text-xs font-medium text-[var(--pw-danger)]">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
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
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a strong password"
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

            <div className="space-y-2">
              <Label htmlFor="register-confirm-password">Confirm Password</Label>
              <Input
                id="register-confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isRateLimited || isSubmitting}
                aria-invalid={Boolean(errors.confirmPassword)}
              />
              {errors.confirmPassword && (
                <p className="text-xs font-medium text-[var(--pw-danger)]">
                  {errors.confirmPassword}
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
                  ? 'Submitting Request...'
                  : 'Request Access'}
            </Button>
          </form>
          )}
        </CardContent>

        <CardFooter className="justify-center border-t border-[var(--pw-border)] pt-5">
          <p className="text-sm text-[var(--pw-muted)]">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[var(--pw-primary)] hover:underline">
              Login
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}

export default RegisterPage
