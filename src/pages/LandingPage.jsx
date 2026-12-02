import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/BrandLogo'
import {
  BoltIcon,
  ChartPulseIcon,
  ShieldCheckIcon,
  UsersIcon,
} from '@/components/Icons'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

const FEATURES = [
  {
    title: 'AI Task Automation',
    description:
      'Automate sprint triage, status summaries, and routine workflows with intelligent AI agents.',
    icon: BoltIcon,
  },
  {
    title: 'Live Team Analytics',
    description:
      'Monitor project velocity, workload balance, and delivery progress in real time.',
    icon: ChartPulseIcon,
  },
  {
    title: 'Team Collaboration',
    description:
      'Keep engineering, product, and operations aligned in one shared workspace.',
    icon: UsersIcon,
  },
  {
    title: 'Enterprise Security',
    description:
      'Role-based access controls and encrypted workspace data built in by default.',
    icon: ShieldCheckIcon,
  },
]

function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--pw-bg)] text-[var(--pw-text)]">
      <Navbar />

      <main className="flex-1">
        <section className="border-b border-[var(--pw-border)] bg-[var(--pw-surface)]">
          <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28 lg:px-8">
            <h1 className="text-4xl font-extrabold tracking-tight text-[var(--pw-text)] sm:text-5xl">
              Intelligent workflows for{' '}
              <span className="text-[var(--pw-primary)]">modern teams</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base text-[var(--pw-muted)] sm:text-lg leading-relaxed">
              PulseWorks-AI helps teams automate daily operations, track project
              progress, and ship faster with clear AI-powered insights.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" className="w-full sm:w-auto" asChild>
                <Link to="/register">Get Started</Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="w-full sm:w-auto"
                asChild
              >
                <Link to="/login">Login</Link>
              </Button>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--pw-text)] sm:text-3xl">
              Key Features
            </h2>
            <p className="mt-2 text-sm text-[var(--pw-muted)] sm:text-base">
              Simple, reliable tools designed to keep your workspace focused and productive.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => {
              const Icon = feature.icon
              return (
                <Card key={feature.title} className="h-full">
                  <CardHeader>
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--pw-surface-alt)] text-[var(--pw-primary)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardHeader>
                </Card>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--pw-border)] bg-[var(--pw-surface)]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-6 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo />
          <p className="text-xs text-[var(--pw-muted)]">
            © {new Date().getFullYear()} PulseWorks-AI
          </p>
          <div className="flex items-center gap-5 text-sm font-medium text-[var(--pw-muted)]">
            <Link to="/login" className="hover:text-[var(--pw-text)]">
              Login
            </Link>
            <Link to="/register" className="hover:text-[var(--pw-text)]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
