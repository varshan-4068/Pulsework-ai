import { cloneElement, isValidElement } from 'react'
import { Link } from 'react-router-dom'
import { cn, evaluatePasswordStrength } from '@/helpers'

export function BrandLogo({ className }) {
  return (
    <Link
      to="/"
      className={cn(
        'inline-flex items-center gap-2.5 font-bold tracking-tight text-[var(--pw-text)] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]',
        className,
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pw-primary)] text-[var(--pw-primary-fg)] shadow-xs">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <circle cx="12" cy="12" r="6" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
          <path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M18.7 5.3l-2.4 2.4M7.7 16.3l-2.4 2.4" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </span>
      <span className="font-heading text-base tracking-tight">
        PulseWorks<span className="text-[var(--pw-primary)]">-AI</span>
      </span>
    </Link>
  )
}

export function MenuIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" x2="20" y1="6" y2="6" /><line x1="4" x2="20" y1="12" y2="12" /><line x1="4" x2="20" y1="18" y2="18" />
    </svg>
  )
}

export function CloseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6 6 18" /><path d="m6 6 12 12" />
    </svg>
  )
}

export function BoltIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  )
}

export function ChartPulseIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" /><path d="m7 14 4-4 3 3 5-6" />
    </svg>
  )
}

export function UsersIcon({ className = 'h-5 w-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

export function HomeIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

export function LayoutDashboardIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" />
    </svg>
  )
}

export function CheckSquareIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="18" height="18" x="3" y="3" rx="2" /><path d="m9 12 2 2 4-4" />
    </svg>
  )
}

export function UploadCloudIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M12 12v9" /><path d="m16 16-4-4-4 4" />
    </svg>
  )
}

export function LogOutIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  )
}

export function EditIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function TrashIcon({ className = 'h-3.5 w-3.5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  )
}

export function SparklesIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" />
    </svg>
  )
}

export function BellIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  )
}

const BTN_VARIANTS = {
  default: 'bg-[var(--pw-primary)] text-[var(--pw-primary-fg)] shadow-xs hover:bg-[var(--pw-primary-hover)] focus-visible:ring-[var(--pw-primary)]',
  secondary: 'bg-[var(--pw-surface-alt)] text-[var(--pw-text)] hover:opacity-90 focus-visible:ring-[var(--pw-primary)]',
  outline: 'border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-text)] hover:bg-[var(--pw-surface-alt)] focus-visible:ring-[var(--pw-primary)]',
  ghost: 'text-[var(--pw-muted)] hover:bg-[var(--pw-surface-alt)] hover:text-[var(--pw-text)] focus-visible:ring-[var(--pw-primary)]',
  destructive: 'border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)] hover:bg-[var(--pw-danger)]/20 focus-visible:ring-[var(--pw-danger)]',
}

const BTN_SIZES = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-8 rounded-md px-3 text-xs',
  lg: 'h-11 rounded-lg px-6 text-sm',
}

export function Button({ className, variant = 'default', size = 'default', asChild = false, type = 'button', children, ...props }) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    BTN_VARIANTS[variant] ?? BTN_VARIANTS.default,
    BTN_SIZES[size] ?? BTN_SIZES.default,
    className,
  )
  if (asChild && isValidElement(children)) {
    return cloneElement(children, { ...props, className: cn(classes, children.props.className) })
  }
  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  )
}

export function Card({ className, ...props }) {
  return <div className={cn('rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-text)] shadow-sm', className)} {...props} />
}

export function CardHeader({ className, ...props }) {
  return <div className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
}

export function CardTitle({ className, ...props }) {
  return <h3 className={cn('text-xl font-semibold tracking-tight text-[var(--pw-text)]', className)} {...props} />
}

export function CardDescription({ className, ...props }) {
  return <p className={cn('text-sm text-[var(--pw-muted)] leading-relaxed', className)} {...props} />
}

export function CardContent({ className, ...props }) {
  return <div className={cn('p-6 pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }) {
  return <div className={cn('flex items-center p-6 pt-0', className)} {...props} />
}

export function Input({ className, type = 'text', ...props }) {
  return (
    <input
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3.5 py-2 text-sm text-[var(--pw-text)] transition-colors placeholder:text-[var(--pw-muted)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--pw-danger)]',
        className,
      )}
      {...props}
    />
  )
}

export function Label({ className, ...props }) {
  return <label className={cn('text-sm font-medium leading-none text-[var(--pw-text)]', className)} {...props} />
}

const TONE_BAR_CLASSES = {
  danger: 'bg-[var(--pw-danger)]',
  warning: 'bg-[var(--pw-warning)]',
  accent: 'bg-[var(--pw-accent)]',
  success: 'bg-[var(--pw-success)]',
  muted: 'bg-[var(--pw-border)]',
}

const TONE_TEXT_CLASSES = {
  danger: 'text-[var(--pw-danger)]',
  warning: 'text-[var(--pw-warning)]',
  accent: 'text-[var(--pw-accent)]',
  success: 'text-[var(--pw-success)]',
  muted: 'text-[var(--pw-muted)]',
}

export function PasswordStrength({ password = '' }) {
  if (!password) return null

  const { passedCount, label, tone, checks } = evaluatePasswordStrength(password)
  const activeBarClass = TONE_BAR_CLASSES[tone] || TONE_BAR_CLASSES.muted
  const labelClass = TONE_TEXT_CLASSES[tone] || TONE_TEXT_CLASSES.muted

  return (
    <div className="space-y-2 pt-1" aria-live="polite">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[var(--pw-muted)]">Password strength</span>
        <span className={`font-semibold ${labelClass}`}>{label}</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5" role="progressbar" aria-valuenow={passedCount} aria-valuemin={0} aria-valuemax={5}>
        {checks.map((check, index) => (
          <div
            key={check.id}
            className={`h-1.5 rounded-full transition-colors ${
              index < passedCount ? activeBarClass : 'bg-[var(--pw-border)]'
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        {checks.map((check) => (
          <li
            key={check.id}
            className={
              check.passed
                ? 'font-medium text-[var(--pw-success)]'
                : 'text-[var(--pw-muted)]'
            }
          >
            {check.passed ? '✓' : '○'} {check.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
