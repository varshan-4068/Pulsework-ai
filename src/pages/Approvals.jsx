import { useState } from 'react'
import { Link } from 'react-router-dom'
import { WorkspaceLayout } from '@/components/Layout'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  TrashIcon,
} from '@/components/UI'
import { getApiErrorMessage } from '@/helpers'

function ApprovalsPage({
  pendingUsers,
  teams,
  dbError,
  onApproveUser,
  onRejectUser,
  onDeleteUser,
}) {
  const [selectedTeams, setSelectedTeams] = useState({})
  const [roles, setRoles] = useState({})
  const [busyId, setBusyId] = useState(null)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const pendingList = pendingUsers.filter((u) => u.approvalStatus === 'pending')
  const rejectedList = pendingUsers.filter((u) => u.approvalStatus === 'rejected')

  async function handleApprove(requestUser) {
    const teamId = selectedTeams[requestUser.id] || (teams.length === 1 ? teams[0].id : '')
    if (!teamId) {
      setErrorMessage(`Select a team before approving "${requestUser.name}".`)
      return
    }
    setErrorMessage('')
    setStatusMessage('')
    setBusyId(requestUser.id)
    try {
      const role = (roles[requestUser.id] || 'Member').trim() || 'Member'
      await onApproveUser(requestUser.id, { teamId, role })
      const teamName = teams.find((t) => t.id === teamId)?.name || 'team'
      setStatusMessage(`Approved "${requestUser.name}" and assigned to ${teamName}.`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to approve sign-in request'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleReject(requestUser) {
    setErrorMessage('')
    setStatusMessage('')
    setBusyId(requestUser.id)
    try {
      await onRejectUser(requestUser.id)
      setStatusMessage(`Declined sign-in request for "${requestUser.name}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to decline sign-in request'))
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(requestUser) {
    setErrorMessage('')
    setStatusMessage('')
    setBusyId(requestUser.id)
    try {
      await onDeleteUser(requestUser.id)
      setStatusMessage(`Removed request for "${requestUser.name}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to remove request'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <WorkspaceLayout title="Sign-in Approvals">
      {dbError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {dbError}
        </div>
      )}

      {teams.length === 0 && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-[var(--pw-warning)]">
            Create at least one team before approving new sign-ins so members can be assigned to a team.
          </p>
          <Button size="sm" variant="outline" asChild>
            <Link to="/team">Create a Team</Link>
          </Button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-4 py-3 text-sm text-[var(--pw-text)]"
        >
          {statusMessage}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            Pending Sign-in Requests ({pendingList.length})
          </CardTitle>
          <CardDescription>
            Review new user registrations, assign each approved user to a team, or decline access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingList.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
              No pending sign-in requests right now.
            </p>
          ) : (
            <div className="space-y-4">
              {pendingList.map((reqUser) => {
                const selectedTeam =
                  selectedTeams[reqUser.id] ?? (teams.length === 1 ? teams[0].id : '')
                const roleValue = roles[reqUser.id] ?? 'Member'
                const isBusy = busyId === reqUser.id
                return (
                  <div
                    key={reqUser.id}
                    className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-4 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[var(--pw-text)]">
                          {reqUser.name}
                        </p>
                        <p className="text-xs text-[var(--pw-muted)]">{reqUser.email}</p>
                      </div>
                      <span className="rounded-full border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 px-2.5 py-0.5 text-xs font-medium text-[var(--pw-warning)]">
                        Pending Approval
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`approve-team-${reqUser.id}`}>Assign Team</Label>
                        <select
                          id={`approve-team-${reqUser.id}`}
                          value={selectedTeam}
                          onChange={(e) =>
                            setSelectedTeams((prev) => ({
                              ...prev,
                              [reqUser.id]: e.target.value,
                            }))
                          }
                          disabled={teams.length === 0 || isBusy}
                          className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]/40"
                        >
                          <option value="">Select a team...</option>
                          {teams.map((team) => (
                            <option key={team.id} value={team.id}>
                              {team.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor={`approve-role-${reqUser.id}`}>Role</Label>
                        <Input
                          id={`approve-role-${reqUser.id}`}
                          value={roleValue}
                          onChange={(e) =>
                            setRoles((prev) => ({
                              ...prev,
                              [reqUser.id]: e.target.value,
                            }))
                          }
                          placeholder="e.g. Frontend Developer"
                          disabled={isBusy}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isBusy || teams.length === 0}
                        onClick={() => handleApprove(reqUser)}
                      >
                        {isBusy ? 'Processing...' : 'Approve & Assign Team'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleReject(reqUser)}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {rejectedList.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Declined Requests ({rejectedList.length})</CardTitle>
            <CardDescription>
              Previously declined sign-in requests. You can still approve and assign them to a team or remove them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {rejectedList.map((reqUser) => {
                const selectedTeam =
                  selectedTeams[reqUser.id] ?? (teams.length === 1 ? teams[0].id : '')
                const isBusy = busyId === reqUser.id
                return (
                  <div
                    key={reqUser.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--pw-danger)]/30 bg-[var(--pw-bg)]/70 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--pw-text)]">{reqUser.name}</p>
                        <span className="rounded-full border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-2 py-0.5 text-[10px] font-semibold text-[var(--pw-danger)]">
                          Declined
                        </span>
                      </div>
                      <p className="text-xs text-[var(--pw-muted)]">{reqUser.email}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Assign team for ${reqUser.name}`}
                        value={selectedTeam}
                        onChange={(e) =>
                          setSelectedTeams((prev) => ({
                            ...prev,
                            [reqUser.id]: e.target.value,
                          }))
                        }
                        disabled={teams.length === 0 || isBusy}
                        className="flex h-9 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-surface)] px-2.5 text-xs text-[var(--pw-text)]"
                      >
                        <option value="">Select team...</option>
                        {teams.map((team) => (
                          <option key={team.id} value={team.id}>
                            {team.name}
                          </option>
                        ))}
                      </select>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy || teams.length === 0}
                        onClick={() => handleApprove(reqUser)}
                      >
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleDelete(reqUser)}
                      >
                        <TrashIcon />
                        <span>Remove</span>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </WorkspaceLayout>
  )
}

export default ApprovalsPage
