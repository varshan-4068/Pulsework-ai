import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import {
  CheckSquareIcon,
  CloseIcon,
  HomeIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  UsersIcon,
} from '@/components/Icons'
import { cn } from '@/lib/utils'

const MENU_ITEMS = [
  { label: 'Home', to: '/', icon: HomeIcon },
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboardIcon },
  { label: 'Task', to: '/tasks', icon: CheckSquareIcon },
  { label: 'Team', to: '/team', icon: UsersIcon },
]

function SidebarContent({ onNavigate, onSignout }) {
  return (
    <div className="flex h-full flex-col justify-between bg-[var(--pw-sidebar)] px-4 py-6">
      <div className="space-y-8">
        <div className="px-2">
          <BrandLogo />
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[var(--pw-primary)] text-[var(--pw-primary-fg)]'
                      : 'text-[var(--pw-muted)] hover:bg-[var(--pw-surface-alt)] hover:text-[var(--pw-text)]',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--pw-border)] pt-4">
        <button
          type="button"
          onClick={onSignout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-[var(--pw-danger)] transition-colors hover:bg-[var(--pw-danger)]/10 cursor-pointer"
        >
          <LogOutIcon className="h-4 w-4 shrink-0" />
          <span>Signout</span>
        </button>
      </div>
    </div>
  )
}

function WorkspaceLayout({ children, title }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignout = () => {
    setMobileOpen(false)
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[var(--pw-bg)] text-[var(--pw-text)] lg:flex">
      <aside className="hidden lg:block lg:w-60 lg:shrink-0 lg:border-r lg:border-[var(--pw-border)] lg:bg-[var(--pw-sidebar)]">
        <div className="sticky top-0 h-screen">
          <SidebarContent onSignout={handleSignout} />
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--pw-border)] bg-[var(--pw-surface)] px-4 sm:px-6 lg:hidden">
          <BrandLogo />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--pw-border)] text-[var(--pw-text)] hover:bg-[var(--pw-surface-alt)]"
          >
            {mobileOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-60 max-w-[80vw] border-r border-[var(--pw-border)] bg-[var(--pw-sidebar)] shadow-xl">
              <SidebarContent
                onNavigate={() => setMobileOpen(false)}
                onSignout={handleSignout}
              />
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-5xl space-y-6">
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-[var(--pw-text)] sm:text-3xl">
                {title}
              </h1>
            )}
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

export { WorkspaceLayout }
