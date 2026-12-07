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

const EMPTY_FORM = {
  name: '',
  role: '',
  email: '',
  status: 'Active',
}

function TeamPage({
  members,
  currentUser,
  dbError,
  onEditMember,
  onDeleteMember,
  onReportMember,
  onToggleActivation,
}) {
  const isAdmin = Boolean(currentUser?.isAdmin)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [reportingMember, setReportingMember] = useState(null)
  const [reportReason, setReportReason] = useState('')
  const [isReporting, setIsReporting] = useState(false)
  const [togglingId, setTogglingId] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!editingId || !isAdmin) return

    const nextErrors = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Name must be at least 2 characters'
    if (form.role.trim().length < 2) nextErrors.role = 'Role must be at least 2 characters'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setErrorMessage('')
    setStatusMessage('')
    setIsSubmitting(true)
    try {
      await onEditMember({ id: editingId, ...form })
      setStatusMessage(`Updated member "${form.name}".`)
      setEditingId(null)
      setForm(EMPTY_FORM)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to update member'))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleStartEdit(member) {
    if (!isAdmin) return
    setReportingMember(null)
    setEditingId(member.id)
    setStatusMessage('')
    setErrorMessage('')
    setErrors({})
    setForm({
      name: member.name,
      role: member.role,
      email: member.email,
      status: member.status,
    })
  }

  function handleCancelEdit() {
    setEditingId(null)
    setStatusMessage('')
    setErrorMessage('')
    setErrors({})
    setForm(EMPTY_FORM)
  }

  async function handleDelete(member) {
    if (!isAdmin) return
    setErrorMessage('')
    setStatusMessage('')
    try {
      await onDeleteMember(member.id)
      if (editingId === member.id) {
        setEditingId(null)
        setForm(EMPTY_FORM)
      }
      if (reportingMember?.id === member.id) {
        setReportingMember(null)
        setReportReason('')
      }
      setStatusMessage(`Removed member "${member.name}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete member'))
    }
  }

  function handleStartReport(member) {
    if (!isAdmin) return
    setEditingId(null)
    setReportingMember(member)
    setReportReason(member.reportReason || '')
    setStatusMessage('')
    setErrorMessage('')
  }

  async function handleSubmitReport(event) {
    event.preventDefault()
    if (!isAdmin || !reportingMember) return
    setErrorMessage('')
    setStatusMessage('')
    setIsReporting(true)
    try {
      await onReportMember(reportingMember.id, { reason: reportReason })
      setStatusMessage(`Reported member "${reportingMember.name}".`)
      setReportingMember(null)
      setReportReason('')
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to report member'))
    } finally {
      setIsReporting(false)
    }
  }

  async function handleClearReport(member) {
    if (!isAdmin) return
    setErrorMessage('')
    setStatusMessage('')
    try {
      await onReportMember(member.id, { clear: true })
      setStatusMessage(`Cleared report for "${member.name}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to clear report'))
    }
  }

  async function handleToggleActivation(member) {
    if (!isAdmin || !onToggleActivation) return
    const nextActive = member.isActive === false
    setErrorMessage('')
    setStatusMessage('')
    setTogglingId(member.id)
    try {
      await onToggleActivation(member.id, nextActive)
      setStatusMessage(
        nextActive
          ? `Activated account for "${member.name}".`
          : `Deactivated account for "${member.name}".`,
      )
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, `Failed to ${nextActive ? 'activate' : 'deactivate'} account`),
      )
    } finally {
      setTogglingId(null)
    }
  }

  function handleExportReport() {
    if (!isAdmin) return
    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const header = ['Name', 'Email', 'Role', 'Status', 'Account', 'Reported', 'Report Reason']
    const rows = members.map((m) =>
      [
        m.name,
        m.email,
        m.role,
        m.status,
        m.isActive === false ? 'Deactivated' : 'Active',
        m.reported ? 'Yes' : 'No',
        m.reportReason || '',
      ]
        .map(escapeCsv)
        .join(','),
    )
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'team-members-report.csv'
    link.click()
    URL.revokeObjectURL(url)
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

      {!editingId && !reportingMember && errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {errorMessage}
        </div>
      )}

      {!editingId && !reportingMember && statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-4 py-3 text-sm text-[var(--pw-text)]"
        >
          {statusMessage}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {isAdmin && reportingMember && (
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg">Report Team Member</CardTitle>
              <CardDescription>
                Flag {reportingMember.name} ({reportingMember.email}) for admin review.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitReport} className="space-y-4">
                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-3 py-2 text-sm text-[var(--pw-danger)]"
                  >
                    {errorMessage}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="report-reason">Reason</Label>
                  <textarea
                    id="report-reason"
                    rows={3}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    placeholder="Describe the issue (3-300 characters)..."
                    className="w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" variant="destructive" className="flex-1" size="lg" disabled={isReporting}>
                    {isReporting ? 'Submitting...' : 'Submit Report'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => {
                      setReportingMember(null)
                      setReportReason('')
                      setErrorMessage('')
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isAdmin && editingId && (
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="text-lg">Edit Team Member</CardTitle>
              <CardDescription>
                Update signed-in member details below.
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
                  <Label htmlFor="member-name">Full Name</Label>
                  <Input
                    id="member-name"
                    placeholder="e.g. Jordan Lee"
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    aria-invalid={Boolean(errors.name)}
                  />
                  {errors.name && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.name}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="member-role">Role</Label>
                  <Input
                    id="member-role"
                    placeholder="e.g. AI Engineer"
                    value={form.role}
                    onChange={(e) => updateField('role', e.target.value)}
                    aria-invalid={Boolean(errors.role)}
                  />
                  {errors.role && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.role}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="member-email">Email</Label>
                  <Input
                    id="member-email"
                    type="email"
                    placeholder="member@pulseworks.ai"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                  />
                  {errors.email && (
                    <p className="text-xs font-medium text-[var(--pw-danger)]">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="member-status">Status</Label>
                  <select
                    id="member-status"
                    value={form.status}
                    onChange={(e) => updateField('status', e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
                  >
                    <option value="Active">Active</option>
                    <option value="Away">Away</option>
                  </select>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1" size="lg" disabled={isSubmitting}>
                    Update Member
                  </Button>
                  <Button type="button" variant="outline" size="lg" onClick={handleCancelEdit}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className={isAdmin && (editingId || reportingMember) ? 'lg:col-span-7' : 'lg:col-span-12'}>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">
                Team Members ({members.length})
              </CardTitle>
              <CardDescription>
                {isAdmin
                  ? 'Signed-in workspace users. As an admin, you can edit, report, or remove team members.'
                  : 'Signed-in workspace users. Only admins can edit, report, or delete team members.'}
              </CardDescription>
            </div>
            {isAdmin && members.length > 0 && (
              <Button type="button" variant="outline" size="sm" onClick={handleExportReport}>
                Export CSV Report
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
                No signed-in team members yet.
              </p>
            ) : (
              <div className={`grid gap-3 ${isAdmin && (editingId || reportingMember) ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {members.map((member) => {
                  const isSelf = member.id === currentUser?.id
                  const isAccountActive = member.isActive !== false
                  return (
                    <div
                      key={member.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        editingId === member.id || reportingMember?.id === member.id
                          ? 'border-[var(--pw-primary)] bg-[var(--pw-surface-alt)]'
                          : !isAccountActive
                            ? 'border-[var(--pw-danger)]/30 bg-[var(--pw-bg)]/60 opacity-85'
                            : 'border-[var(--pw-border)] bg-[var(--pw-bg)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-semibold text-[var(--pw-text)]">
                              {member.name}
                            </p>
                            {isSelf && (
                              <span className="rounded-full border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--pw-muted)]">
                                You
                              </span>
                            )}
                            {member.isAdmin && (
                              <span className="rounded-full border border-[var(--pw-primary)]/40 bg-[var(--pw-primary)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pw-primary)]">
                                Admin
                              </span>
                            )}
                            {!isAccountActive && (
                              <span className="rounded-full border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pw-danger)]">
                                Deactivated
                              </span>
                            )}
                            {isAdmin && member.reported && (
                              <span className="rounded-full border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pw-danger)]">
                                Reported
                              </span>
                            )}
                          </div>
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
                      {isAdmin && member.reported && member.reportReason && (
                        <p className="mt-2 rounded-md border border-[var(--pw-danger)]/30 bg-[var(--pw-danger)]/5 px-2 py-1 text-xs text-[var(--pw-danger)]">
                          Report: {member.reportReason}
                        </p>
                      )}
                      {isAdmin && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={() => handleStartEdit(member)}>
                            <EditIcon />
                            <span>Edit</span>
                          </Button>
                          {!isSelf && (
                            <>
                              <Button
                                type="button"
                                variant={isAccountActive ? 'outline' : 'secondary'}
                                size="sm"
                                disabled={togglingId === member.id}
                                onClick={() => handleToggleActivation(member)}
                                className={
                                  isAccountActive
                                    ? 'border-[var(--pw-warning)]/40 text-[var(--pw-warning)] hover:bg-[var(--pw-warning)]/10'
                                    : 'border border-[var(--pw-success)]/40 bg-[var(--pw-success)]/10 text-[var(--pw-success)] hover:bg-[var(--pw-success)]/20'
                                }
                              >
                                <span>
                                  {togglingId === member.id
                                    ? isAccountActive
                                      ? 'Deactivating...'
                                      : 'Activating...'
                                    : isAccountActive
                                      ? 'Deactivate'
                                      : 'Activate'}
                                </span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  member.reported ? handleClearReport(member) : handleStartReport(member)
                                }
                              >
                                <span>{member.reported ? 'Clear Report' : 'Report'}</span>
                              </Button>
                              <Button type="button" variant="destructive" size="sm" onClick={() => handleDelete(member)}>
                                <TrashIcon />
                                <span>Delete</span>
                              </Button>
                            </>
                          )}
                        </div>
                      )}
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

export default TeamPage
