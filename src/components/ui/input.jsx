import { forwardRef } from 'react'
import { cn } from '@/lib/utils'

const Input = forwardRef(function Input(
  { className, type = 'text', ...props },
  ref,
) {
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

export { Input }
