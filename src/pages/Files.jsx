import { useRef, useState } from 'react'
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
  UploadCloudIcon,
} from '@/components/UI'
import { getApiErrorMessage } from '@/helpers'

const MAX_FILE_SIZE_MB = 10
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(1)} ${units[index]}`
}

function FilesPage({ files, teams = [], currentUser, dbError, onUploadFile, onDeleteFile }) {
  const isAdmin = Boolean(currentUser?.isAdmin)
  const [selectedFile, setSelectedFile] = useState(null)
  const [selectedTeamId, setSelectedTeamId] = useState('')
  const [uploadedBy, setUploadedBy] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [teamFilter, setTeamFilter] = useState('All')
  const [isUploading, setIsUploading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const fileInputRef = useRef(null)

  const effectiveTeamId = isAdmin
    ? selectedTeamId || (teams.length === 1 ? teams[0].id : '')
    : currentUser?.teamId || ''

  const canUpload = isAdmin ? teams.length > 0 : Boolean(currentUser?.teamId)

  async function handleUpload(event) {
    event.preventDefault()
    setErrorMessage('')
    setStatusMessage('')

    if (isAdmin && !effectiveTeamId) {
      setErrorMessage('Please select a team for this file.')
      return
    }
    if (!isAdmin && !currentUser?.teamId) {
      setErrorMessage('You must be assigned to a team to upload files.')
      return
    }
    if (!selectedFile) {
      setErrorMessage('Please select a file to upload.')
      return
    }
    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setErrorMessage(
        `File "${selectedFile.name}" (${formatBytes(selectedFile.size)}) exceeds the ${MAX_FILE_SIZE_MB} MB size limit.`,
      )
      return
    }

    const normalizedName = selectedFile.name.trim().toLowerCase()
    const duplicate = files.find(
      (f) =>
        f.teamId === effectiveTeamId &&
        (f.originalName || '').trim().toLowerCase() === normalizedName,
    )
    if (duplicate) {
      const teamName =
        teams.find((t) => t.id === effectiveTeamId)?.name ||
        currentUser?.teamName ||
        'this team'
      setErrorMessage(
        `A file named "${selectedFile.name}" already exists in ${teamName}. Files must be unique per team.`,
      )
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)
    if (isAdmin && effectiveTeamId) {
      formData.append('teamId', effectiveTeamId)
    }
    if (uploadedBy.trim()) {
      formData.append('uploadedBy', uploadedBy.trim())
    }

    setIsUploading(true)
    try {
      const uploaded = await onUploadFile(formData)
      const teamLabel = uploaded.teamName ? ` (${uploaded.teamName})` : ''
      setStatusMessage(`Uploaded "${uploaded.originalName}"${teamLabel} to Cloudinary.`)
      setSelectedFile(null)
      setUploadedBy('')
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to upload file'))
    } finally {
      setIsUploading(false)
    }
  }

  async function handleDelete(file) {
    setErrorMessage('')
    setStatusMessage('')
    try {
      await onDeleteFile(file.id)
      setStatusMessage(`Deleted "${file.originalName}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete file'))
    }
  }

  const normalizedSearch = searchQuery.trim().toLowerCase()
  const filteredFiles = files.filter((file) => {
    const matchesTeam = !isAdmin || teamFilter === 'All' || file.teamId === teamFilter
    const matchesSearch =
      !normalizedSearch ||
      (file.originalName || '').toLowerCase().includes(normalizedSearch) ||
      (file.uploadedBy || '').toLowerCase().includes(normalizedSearch) ||
      (file.teamName || '').toLowerCase().includes(normalizedSearch)
    return matchesTeam && matchesSearch
  })

  return (
    <WorkspaceLayout title="Cloud Files">
      {dbError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {dbError}
        </div>
      )}

      {!isAdmin && currentUser?.teamName && (
        <div className="rounded-xl border border-[var(--pw-border)] bg-[var(--pw-surface)] px-4 py-3 text-sm text-[var(--pw-muted)]">
          Showing files scoped to your team:{' '}
          <span className="font-semibold text-[var(--pw-text)]">{currentUser.teamName}</span>. Files uploaded here are unique to and only accessible by your team.
        </div>
      )}

      {!isAdmin && !currentUser?.teamId && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 px-4 py-3 text-sm text-[var(--pw-warning)]"
        >
          You are not assigned to a team yet. Ask an administrator to assign you to a team before uploading or viewing files.
        </div>
      )}

      {isAdmin && teams.length === 0 && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-warning)]/40 bg-[var(--pw-warning)]/10 px-4 py-3 text-sm text-[var(--pw-warning)]"
        >
          Create at least one team on the Team page before uploading team-scoped files.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Upload File</CardTitle>
            <CardDescription>
              Files are stored per team and cannot be accessed by other teams. Filenames must be unique within each team.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpload} className="space-y-4">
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

              {isAdmin && (
                <div className="space-y-2">
                  <Label htmlFor="file-team-select">Team</Label>
                  <select
                    id="file-team-select"
                    value={effectiveTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="flex h-10 w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]"
                  >
                    <option value="">Select a team...</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="file-upload-input">Select File</Label>
                <input
                  ref={fileInputRef}
                  id="file-upload-input"
                  type="file"
                  disabled={!canUpload}
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    setSelectedFile(file)
                    setStatusMessage('')
                    if (file && file.size > MAX_FILE_SIZE_BYTES) {
                      setErrorMessage(
                        `File "${file.name}" (${formatBytes(file.size)}) exceeds the ${MAX_FILE_SIZE_MB} MB size limit.`,
                      )
                    } else {
                      setErrorMessage('')
                    }
                  }}
                  className="block w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--pw-surface-alt)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--pw-text)] hover:file:opacity-90 cursor-pointer disabled:opacity-50"
                />
                <p className="text-xs text-[var(--pw-muted)]">
                  Maximum file size: {MAX_FILE_SIZE_MB} MB.
                </p>
                {selectedFile && (
                  <p
                    className={
                      selectedFile.size > MAX_FILE_SIZE_BYTES
                        ? 'text-xs text-[var(--pw-danger)]'
                        : 'text-xs text-[var(--pw-muted)]'
                    }
                  >
                    Selected: {selectedFile.name} ({formatBytes(selectedFile.size)})
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="file-uploaded-by">Uploaded By (optional)</Label>
                <Input
                  id="file-uploaded-by"
                  value={uploadedBy}
                  onChange={(e) => setUploadedBy(e.target.value)}
                  placeholder={currentUser?.fullName || 'e.g. Alex Morgan'}
                  disabled={!canUpload}
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isUploading || !canUpload}>
                <UploadCloudIcon />
                <span>{isUploading ? 'Uploading...' : 'Upload File'}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">
                  Stored Files ({filteredFiles.length})
                </CardTitle>
                <CardDescription>
                  {isAdmin
                    ? 'Team-isolated cloud files synced with MongoDB.'
                    : 'Cloud files accessible to your team.'}
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search files..."
                  className="h-9 w-44"
                />
                {isAdmin && teams.length > 0 && (
                  <select
                    aria-label="Filter files by team"
                    value={teamFilter}
                    onChange={(e) => setTeamFilter(e.target.value)}
                    className="h-9 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-2.5 text-sm text-[var(--pw-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pw-primary)]"
                  >
                    <option value="All">All Teams</option>
                    {teams.map((team) => (
                      <option key={team.id} value={team.id}>
                        {team.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredFiles.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
                {files.length === 0
                  ? 'No files uploaded yet.'
                  : 'No files match the current filter.'}
              </p>
            ) : (
              <div className="space-y-3">
                {filteredFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="truncate text-sm font-semibold text-[var(--pw-primary)] hover:underline"
                        >
                          {file.originalName}
                        </a>
                        {file.teamName && (
                          <span className="inline-flex items-center rounded-full border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-2 py-0.5 text-[11px] font-medium text-[var(--pw-text)]">
                            {file.teamName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--pw-muted)]">
                        {formatBytes(file.bytes)}
                        {file.format ? ` · ${file.format.toUpperCase()}` : ''}
                        {file.uploadedBy ? ` · By ${file.uploadedBy}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="outline" size="sm" asChild>
                        <a href={file.url} target="_blank" rel="noreferrer">
                          Open
                        </a>
                      </Button>
                      <Button type="button" variant="destructive" size="sm" onClick={() => handleDelete(file)}>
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

export default FilesPage
