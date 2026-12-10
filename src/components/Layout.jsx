import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  BellIcon,
  BrandLogo,
  Button,
  CheckSquareIcon,
  CloseIcon,
  HomeIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  SparklesIcon,
  UploadCloudIcon,
  UsersIcon,
} from '@/components/UI'
import { clearSession, cn, getStoredUser, useNotifications } from '@/helpers'

function formatTimestamp(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const TYPE_STYLES = {
  account_activated: {
    badge: 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]',
    label: 'Activated',
    dot: 'bg-[var(--pw-success)]',
  },
  account_deactivated: {
    badge: 'border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)]',
    label: 'Deactivated',
    dot: 'bg-[var(--pw-danger)]',
  },
  account_locked: {
    badge: 'border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)]',
    label: 'Account Locked',
    dot: 'bg-[var(--pw-danger)]',
  },
  account_unlocked: {
    badge: 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]',
    label: 'Unlocked',
    dot: 'bg-[var(--pw-success)]',
  },
  signup_request: {
    badge: 'border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 text-[var(--pw-warning)]',
    label: 'Sign-in Request',
    dot: 'bg-[var(--pw-warning)]',
  },
  account_approved: {
    badge: 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]',
    label: 'Approved',
    dot: 'bg-[var(--pw-success)]',
  },
  account_rejected: {
    badge: 'border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)]',
    label: 'Declined',
    dot: 'bg-[var(--pw-danger)]',
  },
  info: {
    badge: 'border-[var(--pw-primary)]/40 bg-[var(--pw-primary)]/10 text-[var(--pw-primary)]',
    label: 'Update',
    dot: 'bg-[var(--pw-primary)]',
  },
}

export function NotificationWindow() {
  const {
    notifications,
    unreadCount,
    latestToast,
    dismissToast,
    markAsRead,
    markAllAsRead,
    clearAll,
  } = useNotifications()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!latestToast) return undefined
    const timer = setTimeout(() => {
      dismissToast()
    }, 5000)
    return () => clearTimeout(timer)
  }, [latestToast, dismissToast])

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Open notifications"
          aria-expanded={open}
          className="relative inline-flex items-center gap-2 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface)] px-3 py-2 text-xs font-medium text-[var(--pw-text)] shadow-xs transition-colors hover:bg-[var(--pw-surface-alt)] cursor-pointer"
        >
          <BellIcon className="h-4 w-4 text-[var(--pw-primary)]" />
          <span className="hidden sm:inline">Notifications</span>
          {unreadCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--pw-primary)] px-1.5 text-[10px] font-bold text-[var(--pw-primary-fg)]">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-label="Notifications window"
              className="fixed right-4 top-16 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] shadow-xl sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-96"
            >
              <div className="flex items-center justify-between border-b border-[var(--pw-border)] px-4 py-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-[var(--pw-text)]">
                    Notifications
                  </h2>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[var(--pw-primary)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--pw-primary)]">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <Button type="button" variant="ghost" size="sm" onClick={markAllAsRead}>
                      Mark read
                    </Button>
                  )}
                  {notifications.length > 0 && (
                    <Button type="button" variant="ghost" size="sm" onClick={clearAll}>
                      Clear
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close notifications"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--pw-muted)] hover:bg-[var(--pw-surface-alt)] hover:text-[var(--pw-text)] cursor-pointer"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 divide-y divide-[var(--pw-border)] overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-[var(--pw-muted)]">
                    No notifications yet. Account activation and deactivation updates will appear here.
                  </p>
                ) : (
                  notifications.map((item) => {
                    const style = TYPE_STYLES[item.type] || TYPE_STYLES.info
                    return (
                      <div
                        key={item.id}
                        onClick={() => !item.read && markAsRead(item.id)}
                        className={`px-4 py-3 transition-colors ${
                          item.read
                            ? 'bg-transparent'
                            : 'bg-[var(--pw-surface-alt)]/60 cursor-pointer hover:bg-[var(--pw-surface-alt)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {!item.read && (
                              <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} aria-label="Unread" />
                            )}
                            <span className="text-xs font-semibold text-[var(--pw-text)]">
                              {item.title}
                            </span>
                          </div>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}>
                            {style.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--pw-muted)]">
                          {item.message}
                        </p>
                        {item.createdAt && (
                          <p className="mt-1 text-[10px] text-[var(--pw-muted)]/80">
                            {formatTimestamp(item.createdAt)}
                          </p>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {latestToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full ${(TYPE_STYLES[latestToast.type] || TYPE_STYLES.info).dot}`} />
                <p className="text-sm font-semibold text-[var(--pw-text)]">
                  {latestToast.title}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[var(--pw-muted)]">
                {latestToast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--pw-muted)] hover:bg-[var(--pw-surface-alt)] hover:text-[var(--pw-text)] cursor-pointer"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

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

const MENU_ITEMS = [
  { label: 'Home', to: '/', icon: HomeIcon },
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboardIcon },
  { label: 'Task', to: '/tasks', icon: CheckSquareIcon },
  { label: 'Files', to: '/files', icon: UploadCloudIcon },
  { label: 'Team', to: '/team', icon: UsersIcon },
  { label: 'AI', to: '/ai', icon: SparklesIcon },
]

function getInitials(name, email) {
  const src = (name || email || 'U').trim().split(/\s+/)
  return src.length >= 2
    ? `${src[0][0]}${src[1][0]}`.toUpperCase()
    : src[0].slice(0, 2).toUpperCase()
}

function SidebarContent({ user, onNavigate, onSignout }) {
  const displayName = user?.fullName || user?.email?.split('@')[0] || 'User'
  const displayEmail = user?.email || 'member@pulseworks.ai'
  const items = user?.isAdmin
    ? [
        ...MENU_ITEMS.slice(0, 5),
        { label: 'Approvals', to: '/approvals', icon: UsersIcon },
        MENU_ITEMS[5],
      ]
    : MENU_ITEMS

  return (
    <div className="flex h-full flex-col justify-between bg-[var(--pw-sidebar)] px-4 py-6">
      <div className="space-y-8">
        <div className="px-2">
          <BrandLogo />
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {items.map((item) => {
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

      <div className="space-y-3 border-t border-[var(--pw-border)] pt-4">
        <div className="flex items-center gap-3 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface)]/70 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--pw-primary)] text-xs font-bold text-[var(--pw-primary-fg)]">
            {getInitials(user?.fullName, user?.email)}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-[var(--pw-text)]">{displayName}</p>
              {user?.isAdmin && (
                <span className="shrink-0 rounded-full border border-[var(--pw-primary)]/40 bg-[var(--pw-primary)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pw-primary)]">
                  Admin
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[var(--pw-muted)]">{displayEmail}</p>
            {user?.teamName && (
              <p className="truncate text-[11px] font-medium text-[var(--pw-primary)]">
                Team: {user.teamName}
              </p>
            )}
          </div>
        </div>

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

export function WorkspaceLayout({ children, title }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const user = getStoredUser()

  function handleSignout() {
    setMobileOpen(false)
    clearSession()
    navigate('/login', { replace: true })
    window.dispatchEvent(new Event('pw-signout'))
  }

  return (
    <div className="min-h-screen bg-[image:var(--pw-bg-gradient)] text-[var(--pw-text)] lg:flex">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:border-r lg:border-[var(--pw-border)] lg:bg-[var(--pw-sidebar)]">
        <div className="sticky top-0 h-screen">
          <SidebarContent user={user} onSignout={handleSignout} />
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[var(--pw-border)] bg-[var(--pw-surface)] px-4 sm:px-6 lg:hidden">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <NotificationWindow />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--pw-border)] text-[var(--pw-text)] hover:bg-[var(--pw-surface-alt)]"
            >
              {mobileOpen ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            <div className="relative z-10 w-64 max-w-[80vw] border-r border-[var(--pw-border)] bg-[var(--pw-sidebar)] shadow-xl">
              <SidebarContent user={user} onNavigate={() => setMobileOpen(false)} onSignout={handleSignout} />
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex items-center justify-between gap-4">
              {title ? (
                <h1 className="text-2xl font-bold tracking-tight text-[var(--pw-text)] sm:text-3xl">
                  {title}
                </h1>
              ) : (
                <div />
              )}
              <div className="hidden lg:block">
                <NotificationWindow />
              </div>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
