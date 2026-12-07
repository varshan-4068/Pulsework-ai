import { Link } from 'react-router-dom'
import { WorkspaceLayout } from '@/components/Layout'
import {
  BoltIcon,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartPulseIcon,
  CheckSquareIcon,
  UsersIcon,
} from '@/components/UI'

function DashboardPage({ tasks, members, teams = [], pendingCount = 0, currentUser, dbError }) {
  const isAdmin = Boolean(currentUser?.isAdmin)
  const highPriorityCount = tasks.filter((t) => t.priority === 'High').length
  const completedCount = tasks.filter((t) => t.status === 'Completed').length
  const completionRate = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0

  const stats = [
    { label: 'Total Tasks', value: tasks.length, icon: CheckSquareIcon },
    { label: 'High Priority', value: highPriorityCount, icon: BoltIcon },
    { label: 'Team Members', value: members.length, icon: UsersIcon },
    { label: 'Completion Rate', value: `${completionRate}%`, icon: ChartPulseIcon },
  ]

  return (
    <WorkspaceLayout title="Dashboard">
      {dbError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {dbError}
        </div>
      )}

      {isAdmin && pendingCount > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--pw-warning)]">
            {pendingCount} pending sign-in {pendingCount === 1 ? 'request awaits' : 'requests await'} team assignment and approval.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link to="/approvals">Review Approvals</Link>
          </Button>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--pw-text)]">
            Workspace Overview
          </h2>
          <p className="mt-1 text-sm text-[var(--pw-muted)]">
            {isAdmin
              ? `Managing ${teams.length} ${teams.length === 1 ? 'team' : 'teams'} across the workspace.`
              : currentUser?.teamName
                ? `Team: ${currentUser.teamName} — Track active tasks, priorities, and team progress.`
                : 'Track active tasks, priorities, and team progress.'}
          </p>
        </div>
        <Button asChild>
          <Link to="/tasks">{isAdmin ? 'Create New Task' : 'View Tasks'}</Link>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription className="font-medium">
                  {stat.label}
                </CardDescription>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--pw-surface-alt)] text-[var(--pw-primary)]">
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-[var(--pw-text)]">{stat.value}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg">Recent Tasks</CardTitle>
            <CardDescription>Latest tasks in your workspace</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/tasks">Manage Tasks</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {tasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--pw-muted)]">
              No tasks yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--pw-border)]">
              {tasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--pw-text)]">
                      {task.title}
                    </p>
                    <p className="text-xs text-[var(--pw-muted)]">
                      Assigned to {task.assignee}
                      {task.teamName ? ` · ${task.teamName}` : ''} · {task.status || 'Open'} · {task.priority} priority
                    </p>
                  </div>
                  <span className="text-xs font-medium text-[var(--pw-muted)]">
                    Due {task.dueDate}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </WorkspaceLayout>
  )
}

export default DashboardPage
