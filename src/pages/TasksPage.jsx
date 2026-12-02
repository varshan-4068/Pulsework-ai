import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { EditIcon, TrashIcon } from '@/components/Icons'
import { WorkspaceLayout } from '@/components/WorkspaceLayout'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getApiErrorMessage } from '@/lib/api'

const taskSchema = z.object({
  title: z.string().min(3, 'Task title must be at least 3 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  priority: z.enum(['Low', 'Medium', 'High']),
  status: z.enum(['Open', 'In Progress', 'Completed']),
  assignee: z.string().min(2, 'Please select an assignee'),
  dueDate: z.string().min(1, 'Due date is required'),
})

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

function TasksPage({
  tasks,
  members,
  dbError,
  onAddTask,
  onEditTask,
  onDeleteTask,
}) {
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const defaultAssignee = members[0]?.name || 'Alex Morgan'

  const getEmptyValues = () => ({
    title: '',
    description: '',
    priority: 'Medium',
    status: 'Open',
    assignee: defaultAssignee,
    dueDate: '',
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: getEmptyValues(),
  })

  const onSubmit = async (data) => {
    setErrorMessage('')
    setStatusMessage('')
    try {
      if (editingTaskId) {
        await onEditTask({
          id: editingTaskId,
          ...data,
        })
        setStatusMessage(`Task "${data.title}" updated.`)
        setEditingTaskId(null)
      } else {
        await onAddTask(data)
        setStatusMessage(`Task "${data.title}" created.`)
      }
      reset(getEmptyValues())
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to save task'))
    }
  }

  const handleStartEdit = (task) => {
    setEditingTaskId(task.id)
    setStatusMessage('')
    setErrorMessage('')
    reset({
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: task.status || 'Open',
      assignee: task.assignee,
      dueDate: task.dueDate,
    })
  }

  const handleCancelEdit = () => {
    setEditingTaskId(null)
    setStatusMessage('')
    setErrorMessage('')
    reset(getEmptyValues())
  }

  const handleDelete = async (task) => {
    setErrorMessage('')
    try {
      await onDeleteTask(task.id)
      if (editingTaskId === task.id) {
        setEditingTaskId(null)
        reset(getEmptyValues())
      }
      setStatusMessage(`Task "${task.title}" deleted.`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete task'))
    }
  }

  const handleCycleStatus = async (task) => {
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
    const matchesStatus =
      statusFilter === 'All' || (task.status || 'Open') === statusFilter
    return matchesSearch && matchesStatus
  })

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
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingTaskId ? 'Edit Task' : 'Create New Task'}
            </CardTitle>
            <CardDescription>
              {editingTaskId
                ? 'Update the selected task details below.'
                : 'Add a new task to your PulseWorks-AI workspace.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
                <Label htmlFor="task-title">Task Title</Label>
                <Input
                  id="task-title"
                  placeholder="e.g. Build Q4 analytics report"
                  aria-invalid={Boolean(errors.title)}
                  {...register('title')}
                />
                {errors.title && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="task-description">Description</Label>
                <textarea
                  id="task-description"
                  rows={3}
                  placeholder="Describe the task requirements and deliverables..."
                  aria-invalid={Boolean(errors.description)}
                  className="flex w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3.5 py-2 text-sm text-[var(--pw-text)] placeholder:text-[var(--pw-muted)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)] aria-invalid:border-[var(--pw-danger)]"
                  {...register('description')}
                />
                {errors.description && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.description.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="task-priority">Priority</Label>
                  <select
                    id="task-priority"
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                    {...register('priority')}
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
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                    {...register('status')}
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
                  <select
                    id="task-assignee"
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40 focus-visible:border-[var(--pw-primary)]"
                    {...register('assignee')}
                  >
                    {(members.length > 0 ? members : [{ id: 'default', name: 'Alex Morgan' }]).map(
                      (member) => (
                        <option key={member.id} value={member.name}>
                          {member.name}
                        </option>
                      ),
                    )}
                  </select>
                  {errors.assignee && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.assignee.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="task-due-date">Due Date</Label>
                  <Input
                    id="task-due-date"
                    type="date"
                    aria-invalid={Boolean(errors.dueDate)}
                    {...register('dueDate')}
                  />
                  {errors.dueDate && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.dueDate.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" size="lg" disabled={isSubmitting}>
                  {editingTaskId ? 'Update Task' : 'Create Task'}
                </Button>
                {editingTaskId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleCancelEdit}
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="space-y-4">
            <div>
              <CardTitle className="text-lg">
                Workspace Tasks ({filteredTasks.length})
              </CardTitle>
              <CardDescription>
                Create, read, update, or delete tasks stored in MongoDB.
              </CardDescription>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title or assignee..."
                aria-label="Search tasks"
                className="sm:flex-1"
              />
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
                          <span>Assignee: {task.assignee}</span>
                          <span>Due: {task.dueDate}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleStartEdit(task)}
                          >
                            <EditIcon />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(task)}
                          >
                            <TrashIcon />
                            <span>Delete</span>
                          </Button>
                        </div>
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
