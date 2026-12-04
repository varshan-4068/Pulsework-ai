import { cloneElement, forwardRef, isValidElement } from 'react'
import { cn } from '@/lib/api'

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

export const Button = forwardRef(function Button(
  { className, variant = 'default', size = 'default', asChild = false, type = 'button', children, ...props },
  ref,
) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    BTN_VARIANTS[variant] ?? BTN_VARIANTS.default,
    BTN_SIZES[size] ?? BTN_SIZES.default,
    className,
  )
  if (asChild && isValidElement(children)) {
    return cloneElement(children, { ...props, ref, className: cn(classes, children.props.className) })
  }
  return (
    <button ref={ref} type={type} className={classes} {...props}>
      {children}
    </button>
  )
})

export const Card = forwardRef(function Card({ className, ...props }, ref) {
  return <div ref={ref} className={cn('rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-text)] shadow-sm', className)} {...props} />
})

export const CardHeader = forwardRef(function CardHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6', className)} {...props} />
})

export const CardTitle = forwardRef(function CardTitle({ className, ...props }, ref) {
  return <h3 ref={ref} className={cn('text-xl font-semibold tracking-tight text-[var(--pw-text)]', className)} {...props} />
})

export const CardDescription = forwardRef(function CardDescription({ className, ...props }, ref) {
  return <p ref={ref} className={cn('text-sm text-[var(--pw-muted)] leading-relaxed', className)} {...props} />
})

export const CardContent = forwardRef(function CardContent({ className, ...props }, ref) {
  return <div ref={ref} className={cn('p-6 pt-0', className)} {...props} />
})

export const CardFooter = forwardRef(function CardFooter({ className, ...props }, ref) {
  return <div ref={ref} className={cn('flex items-center p-6 pt-0', className)} {...props} />
})

export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3.5 py-2 text-sm text-[var(--pw-text)] transition-colors placeholder:text-[var(--pw-muted)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--pw-danger)]',
        className,
      )}
      {...props}
    />
  )
})

export const Label = forwardRef(function Label({ className, ...props }, ref) {
  return <label ref={ref} className={cn('text-sm font-medium leading-none text-[var(--pw-text)]', className)} {...props} />
})
