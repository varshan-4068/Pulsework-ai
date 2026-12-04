import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo, CloseIcon, MenuIcon } from '@/components/Icons'
import { Button } from '@/components/UI'

export function Navbar({ user }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--pw-border)] bg-[var(--pw-bg)]/85 text-[var(--pw-text)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        {user ? (
          <Button variant="outline" size="sm" asChild>
            <Link to="/dashboard">Dashboard</Link>
          </Button>
        ) : (
          <>
            <div className="hidden items-center gap-3 md:flex">
              <Button variant="ghost" asChild>
                <Link to="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link to="/register">Register</Link>
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--pw-border)] text-[var(--pw-text)] hover:bg-[var(--pw-surface-alt)] md:hidden"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </>
        )}
      </div>

      {!user && mobileOpen && (
        <div className="border-t border-[var(--pw-border)] bg-[var(--pw-bg)] px-4 py-4 md:hidden">
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="w-full" asChild>
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                Login
              </Link>
            </Button>
            <Button className="w-full" asChild>
              <Link to="/register" onClick={() => setMobileOpen(false)}>
                Register
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  )
}
