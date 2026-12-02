import { cloneElement, forwardRef, isValidElement } from 'react'
import { cn } from '@/lib/utils'

const VARIANT_CLASSES = {
  default:
    'bg-[var(--pw-primary)] text-[var(--pw-primary-fg)] shadow-xs hover:bg-[var(--pw-primary-hover)] focus-visible:ring-[var(--pw-primary)]',
  secondary:
    'bg-[var(--pw-surface-alt)] text-[var(--pw-text)] hover:opacity-90 focus-visible:ring-[var(--pw-primary)]',
  outline:
    'border border-[var(--pw-border)] bg-[var(--pw-surface)] text-[var(--pw-text)] hover:bg-[var(--pw-surface-alt)] focus-visible:ring-[var(--pw-primary)]',
  ghost:
    'text-[var(--pw-muted)] hover:bg-[var(--pw-surface-alt)] hover:text-[var(--pw-text)] focus-visible:ring-[var(--pw-primary)]',
  destructive:
    'border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)] hover:bg-[var(--pw-danger)]/20 focus-visible:ring-[var(--pw-danger)]',
  link: 'text-[var(--pw-primary)] underline-offset-4 hover:underline focus-visible:ring-[var(--pw-primary)]',
}

const SIZE_CLASSES = {
  default: 'h-10 px-4 py-2 text-sm',
  sm: 'h-8 rounded-md px-3 text-xs',
  lg: 'h-11 rounded-lg px-6 text-sm',
}

const Button = forwardRef(function Button(
  {
    className,
    variant = 'default',
    size = 'default',
    asChild = false,
    type = 'button',
    children,
    ...props
  },
  ref,
) {
  const classes = cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
    VARIANT_CLASSES[variant] ?? VARIANT_CLASSES.default,
    SIZE_CLASSES[size] ?? SIZE_CLASSES.default,
    className,
  )

  if (asChild && isValidElement(children)) {
    return cloneElement(children, {
      ...props,
      ref,
      className: cn(classes, children.props.className),
    })
  }

  return (
    <button ref={ref} type={type} className={classes} {...props}>
      {children}
    </button>
  )
})

export { Button }
