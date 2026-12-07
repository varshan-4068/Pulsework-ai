import { useState } from 'react'
import { WorkspaceLayout } from '@/components/Layout'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EditIcon,
  Input,
  Label,
  TrashIcon,
} from '@/components/UI'
import { getApiErrorMessage } from '@/helpers'

const PRIORITY_STYLES = {
  High: 'border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 text-[var(--pw-danger)]',
  Medium: 'border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 text-[var(--pw-warning)]',
  Low: 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]',
}

const STATUS_STYLES = {
  Open: 'border-[var(--pw-border)] bg-[var(--pw-surface-alt)] text-[var(--pw-muted)]',
  'In Progress': 'border-[var(--pw-accent)]/40 bg-[var(--pw-accent)]/10 text-[var(--pw-accent)]',
  Completed: 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]',
}

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Medium',
  status: 'Open',
  assignee: '',
  dueDate: '',
  teamId: '',
}

function TasksPage({ tasks, members, teams = [], currentUser, dbError, onAddTask, onEditTask, onDeleteTask }) {
  const isAdmin = Boolean(currentUser?.isAdmin)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [teamFilter, setTeamFilter] = useState('All')

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!isAdmin) return
    const nextErrors = {}
    if (form.title.trim().length < 3) nextErrors.title = 'Task title must be at least 3 characters'
    if (form.description.trim().length < 10) nextErrors.description = 'Description must be at least 10 characters'
    if (!form.teamId) nextErrors.teamId = 'Please select a team'
    if (form.assignee.trim().length < 2) nextErrors.assignee = 'Please select an assignee'
    if (!form.dueDate) nextErrors.dueDate = 'Due date is required'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setErrorMessage('')
    setStatusMessage('')
    setIsSubmitting(true)
    try {
      if (editingTaskId) {
        await onEditTask({ id: editingTaskId, ...form })
        setStatusMessage(`Task "${form.title}" updated.`)
        setEditingTaskId(null)
      } else {
        await onAddTask(form)
        setStatusMessage(`Task "${form.title}" created.`)
      }
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to save task'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleStartEdit(task) {
    if (!isAdmin) return
    setEditingTaskId(task.id)
    setStatusMessage('')
    setErrorMessage('')
    setErrors({})
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status || 'Open',
      assignee: task.assignee,
      dueDate: task.dueDate,
      teamId: task.teamId || '',
    })
  }

  function handleCancelEdit() {
    setEditingTaskId(null)
    setStatusMessage('')
    setErrorMessage('')
    setErrors({})
    setForm(EMPTY_FORM)
  }

  async function handleDelete(task) {
    setErrorMessage('')
    try {
      await onDeleteTask(task.id)
      if (editingTaskId === task.id) {
        setEditingTaskId(null)
        setForm(EMPTY_FORM)
      }
      setStatusMessage(`Task "${task.title}" deleted.`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete task'))
    }
  }

  async function handleCycleStatus(task) {
    setErrorMessage('')
    const order = ['Open', 'In Progress', 'Completed']
    const nextStatus = order[(order.indexOf(task.status || 'Open') + 1) % order.length]
    try {
      await onEditTask({ ...task, status: nextStatus })
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to update status'))
    }
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.assignee.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'All' || (task.status || 'Open') === statusFilter
    const matchesTeam = !isAdmin || teamFilter === 'All' || task.teamId === teamFilter
    return matchesSearch && matchesStatus && matchesTeam
  })

  const assignableMembers = form.teamId
    ? members.filter((m) => m.teamId === form.teamId)
    : members

  return (
    <WorkspaceLayout title="Tasks">
      {dbError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {dbError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {isAdmin && (
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg">
                {editingTaskId ? 'Edit Task' : 'Create New Task'}
              </CardTitle>
              <CardDescription>
                {editingTaskId
                  ? 'Update task details and team assignment below.'
                  : 'Assign a new task to a specific team.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-3 py-2 text-sm text-[var(--pw-danger)]"
                  >
                    {errorMessage}
                  </div>
                )}

                {statusMessage && (
                  <div
                    role="status"
                    className="rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-3 py-2 text-sm text-[var(--pw-text)]"
                  >
                    {statusMessage}
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="task-team">Team</Label>
                  <select
                    id="task-team"
                    value={form.teamId}
                    onChange={(e) => updateField('teamId', e.target.value)}
                    aria-invalid={Boolean(errors.teamId)}
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                  >
                    <option value="">Select a team...</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                  {errors.teamId && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.teamId}
                    </p>
                  )}
                </div>

              <div className="space-y-2">
                <Label htmlFor="task-title">Task Title</Label>
                <Input
                  id="task-title"
                  placeholder="e.g. Build Q4 analytics report"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  aria-invalid={Boolean(errors.title)}
                />
                {errors.title && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-description">Description</Label>
                <textarea
                  id="task-description"
                  rows={3}
                  placeholder="Describe the task requirements and deliverables..."
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  aria-invalid={Boolean(errors.description)}
                  className="flex w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3.5 py-2 text-sm text-[var(--pw-text)] placeholder:text-[var(--pw-muted)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)] aria-invalid:border-[var(--pw-danger)]"
                />
                {errors.description && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.description}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="task-priority">Priority</Label>
                  <select
                    id="task-priority"
                    value={form.priority}
                    onChange={(e) => updateField('priority', e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="task-status">Status</Label>
                  <select
                    id="task-status"
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                  >
                    <option value="Open">Open</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="task-assignee">Assignee</Label>
                  <Input
                    id="task-assignee"
                    list="task-assignee-options"
                    placeholder="Enter or select assignee"
                    value={form.assignee}
                    onChange={(e) => updateField('assignee', e.target.value)}
                    aria-invalid={Boolean(errors.assignee)}
                  />
                  <datalist id="task-assignee-options">
                    {assignableMembers.map((member) => (
                      <option key={member.id} value={member.name} />
                    ))}
                  </datalist>
                  {errors.assignee && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.assignee}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="task-due-date">Due Date</Label>
                  <Input
                    id="task-due-date"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => updateField('dueDate', e.target.value)}
                    aria-invalid={Boolean(errors.dueDate)}
                  />
                  {errors.dueDate && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.dueDate}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" size="lg" disabled={isSubmitting}>
                  {editingTaskId ? 'Update Task' : 'Create Task'}
                </Button>
                {editingTaskId && (
                  <Button type="button" variant="outline" size="lg" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
        )}

        <Card className={isAdmin ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <CardHeader className="space-y-4">
            <div>
              <CardTitle className="text-lg">
                {isAdmin ? 'All Team Tasks' : `${currentUser?.teamName || 'Team'} Tasks`} ({filteredTasks.length})
              </CardTitle>
              <CardDescription>
                {isAdmin
                  ? 'Manage tasks across all teams. Members can only view tasks assigned to their team.'
                  : 'Tasks assigned to your team. Click a status badge to update progress.'}
              </CardDescription>
            </div>
            {!isAdmin && errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-3 py-2 text-sm text-[var(--pw-danger)]"
              >
                {errorMessage}
              </div>
            )}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title or assignee..."
                aria-label="Search tasks"
                className="sm:flex-1"
              />
              {isAdmin && (
                <select
                  aria-label="Filter by team"
                  value={teamFilter}
                  onChange={(e) => setTeamFilter(e.target.value)}
                  className="flex h-10 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
                >
                  <option value="All">All Teams</option>
                  {teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex h-10 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
              >
                <option value="All">All Statuses</option>
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </CardHeader>
          <CardContent>
            {filteredTasks.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
                No matching tasks found.
              </p>
            ) : (
              <div className="space-y-3">
                {filteredTasks.map((task) => {
                  const isEditing = editingTaskId === task.id
                  const taskStatus = task.status || 'Open'
                  return (
                    <div
                      key={task.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        isEditing
                          ? 'border-[var(--pw-primary)] bg-[var(--pw-surface-alt)]'
                          : 'border-[var(--pw-border)] bg-[var(--pw-bg)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--pw-text)]">
                          {task.title}
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCycleStatus(task)}
                            title="Click to cycle status"
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium cursor-pointer ${STATUS_STYLES[taskStatus]}`}
                          >
                            {taskStatus}
                          </button>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[task.priority]}`}
                          >
                            {task.priority}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-[var(--pw-muted)] leading-relaxed">
                        {task.description}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--pw-muted)]">
                          {task.teamName && (
                            <span className="rounded-full border border-[var(--pw-primary)]/30 bg-[var(--pw-primary)]/10 px-2 py-0.5 text-[11px] font-medium text-[var(--pw-primary)]">
                              {task.teamName}
                            </span>
                          )}
                          <span>Assignee: {task.assignee}</span>
                          <span>Due: {task.dueDate}</span>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={() => handleStartEdit(task)}>
                              <EditIcon />
                              <span>Edit</span>
                            </Button>
                            <Button type="button" variant="destructive" size="sm" onClick={() => handleDelete(task)}>
                              <TrashIcon />
                              <span>Delete</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </WorkspaceLayout>
  )
}

export default TasksPage
