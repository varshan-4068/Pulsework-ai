import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

function BrandLogo({ className }) {
  return (
    <Link
      to="/"
      className={cn(
        'inline-flex items-center gap-2.5 font-bold tracking-tight text-[var(--pw-text)] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]',
        className,
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--pw-primary)] text-[var(--pw-primary-fg)] shadow-xs">
        <svg
          className="h-4 w-4"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" fill="currentColor" />
          <circle
            cx="12"
            cy="12"
            r="6"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <path
            d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M18.7 5.3l-2.4 2.4M7.7 16.3l-2.4 2.4"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="font-heading text-base tracking-tight">
        PulseWorks<span className="text-[var(--pw-primary)]">-AI</span>
      </span>
    </Link>
  )
}

export { BrandLogo }
