import { Link } from 'react-router-dom'
import { Navbar } from '@/components/Navbar'
import { Button } from '@/components/UI'

function LandingPage({ user }) {
  return (
    <div className="min-h-screen flex flex-col bg-[image:var(--pw-bg-gradient)] text-[var(--pw-text)]">
      <Navbar user={user} />

      <main className="flex-1 flex items-center justify-center">
        <section className="w-full">
          <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
            <h1 className="text-4xl font-extrabold tracking-tight text-[var(--pw-text)] sm:text-5xl">
              Organize your work with clarity.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-[var(--pw-muted)] sm:text-lg leading-relaxed">
              Manage tasks, coordinate your team, and keep project files in one focused workspace.
            </p>
            <p className="mt-4 text-sm italic text-[var(--pw-muted)]">
              &ldquo;Simplicity is the ultimate sophistication in how teams build.&rdquo;
            </p>
            {!user && (
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Button size="lg" className="w-full sm:w-auto" asChild>
                  <Link to="/register">Get Started</Link>
                </Button>
                <Button variant="outline" size="lg" className="w-full sm:w-auto" asChild>
                  <Link to="/login">Login</Link>
                </Button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default LandingPage
