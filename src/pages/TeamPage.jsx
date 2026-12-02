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

const memberSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.string().min(2, 'Role must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  status: z.enum(['Active', 'Away']),
})

const DEFAULT_VALUES = {
  name: '',
  role: '',
  email: '',
  status: 'Active',
}

function TeamPage({
  members,
  dbError,
  onAddMember,
  onEditMember,
  onDeleteMember,
}) {
  const [editingId, setEditingId] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(memberSchema),
    defaultValues: DEFAULT_VALUES,
  })

  const onSubmit = async (data) => {
    setErrorMessage('')
    setStatusMessage('')
    try {
      if (editingId) {
        await onEditMember({ id: editingId, ...data })
        setStatusMessage(`Updated member "${data.name}".`)
        setEditingId(null)
      } else {
        await onAddMember(data)
        setStatusMessage(`Added member "${data.name}".`)
      }
      reset(DEFAULT_VALUES)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to save member'))
    }
  }

  const handleStartEdit = (member) => {
    setEditingId(member.id)
    setStatusMessage('')
    setErrorMessage('')
    reset({
      name: member.name,
      role: member.role,
      email: member.email,
      status: member.status,
    })
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setStatusMessage('')
    setErrorMessage('')
    reset(DEFAULT_VALUES)
  }

  const handleDelete = async (member) => {
    setErrorMessage('')
    try {
      await onDeleteMember(member.id)
      if (editingId === member.id) {
        setEditingId(null)
        reset(DEFAULT_VALUES)
      }
      setStatusMessage(`Removed member "${member.name}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete member'))
    }
  }

  return (
    <WorkspaceLayout title="Team">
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
              {editingId ? 'Edit Team Member' : 'Add Team Member'}
            </CardTitle>
            <CardDescription>
              {editingId
                ? 'Update team member details below.'
                : 'Invite a new member to your PulseWorks-AI workspace.'}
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
                <Label htmlFor="member-name">Full Name</Label>
                <Input
                  id="member-name"
                  placeholder="e.g. Jordan Lee"
                  aria-invalid={Boolean(errors.name)}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="member-role">Role</Label>
                <Input
                  id="member-role"
                  placeholder="e.g. AI Engineer"
                  aria-invalid={Boolean(errors.role)}
                  {...register('role')}
                />
                {errors.role && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.role.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="member-email">Email</Label>
                <Input
                  id="member-email"
                  type="email"
                  placeholder="member@pulseworks.ai"
                  aria-invalid={Boolean(errors.email)}
                  {...register('email')}
                />
                {errors.email && (
                  <p className="text-xs font-medium text-[var(--pw-danger)]">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="member-status">Status</Label>
                <select
                  id="member-status"
                  className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
                  {...register('status')}
                >
                  <option value="Active">Active</option>
                  <option value="Away">Away</option>
                </select>
              </div>

              <div className="flex gap-2">
                <Button type="submit" className="flex-1" size="lg" disabled={isSubmitting}>
                  {editingId ? 'Update Member' : 'Add Member'}
                </Button>
                {editingId && (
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
          <CardHeader>
            <CardTitle className="text-lg">
              Team Members ({members.length})
            </CardTitle>
            <CardDescription>
              Manage workspace members stored in MongoDB.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
                No team members yet. Add a member using the form.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      editingId === member.id
                        ? 'border-[var(--pw-primary)] bg-[var(--pw-surface-alt)]'
                        : 'border-[var(--pw-border)] bg-[var(--pw-bg)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[var(--pw-text)]">
                          {member.name}
                        </p>
                        <p className="text-xs text-[var(--pw-muted)]">
                          {member.role}
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          member.status === 'Active'
                            ? 'border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)]'
                            : 'border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 text-[var(--pw-warning)]'
                        }`}
                      >
                        {member.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[var(--pw-muted)]">
                      {member.email}
                    </p>
                    <div className="mt-3 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleStartEdit(member)}
                      >
                        <EditIcon />
                        <span>Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(member)}
                      >
                        <TrashIcon />
                        <span>Delete</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </WorkspaceLayout>
  )
}

export default TeamPage
