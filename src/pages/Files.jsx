import { useRef, useState } from 'react'
import { TrashIcon, UploadCloudIcon } from '@/components/Icons'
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
} from '@/components/UI'
import { getApiErrorMessage } from '@/lib/api'

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(1)} ${units[index]}`
}

function FilesPage({ files, dbError, onUploadFile, onDeleteFile }) {
  const [selectedFile, setSelectedFile] = useState(null)
  const [uploadedBy, setUploadedBy] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const fileInputRef = useRef(null)

  const handleUpload = async (event) => {
    event.preventDefault()
    setErrorMessage('')
    setStatusMessage('')

    if (!selectedFile) {
      setErrorMessage('Please select a file to upload.')
      return
    }

    const formData = new FormData()
    formData.append('file', selectedFile)
    if (uploadedBy.trim()) {
      formData.append('uploadedBy', uploadedBy.trim())
    }

    setIsUploading(true)
    try {
      const uploaded = await onUploadFile(formData)
      setStatusMessage(`Uploaded "${uploaded.originalName}" to Cloudinary.`)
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

  const handleDelete = async (file) => {
    setErrorMessage('')
    setStatusMessage('')
    try {
      await onDeleteFile(file.id)
      setStatusMessage(`Deleted "${file.originalName}".`)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to delete file'))
    }
  }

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

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-lg">Upload File</CardTitle>
            <CardDescription>
              Select a file to store in cloud storage.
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

              <div className="space-y-2">
                <Label htmlFor="file-upload-input">Select File</Label>
                <input
                  ref={fileInputRef}
                  id="file-upload-input"
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3 py-2 text-sm text-[var(--pw-text)] file:mr-3 file:rounded-md file:border-0 file:bg-[var(--pw-surface-alt)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--pw-text)] hover:file:opacity-90 cursor-pointer"
                />
                {selectedFile && (
                  <p className="text-xs text-[var(--pw-muted)]">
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
                  placeholder="e.g. Alex Morgan"
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={isUploading}>
                <UploadCloudIcon />
                <span>{isUploading ? 'Uploading...' : 'Upload File'}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-lg">Stored Files ({files.length})</CardTitle>
            <CardDescription>
              Cloud files synced with MongoDB.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {files.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--pw-muted)]">
                No files uploaded yet.
              </p>
            ) : (
              <div className="space-y-3">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-sm font-semibold text-[var(--pw-primary)] hover:underline"
                      >
                        {file.originalName}
                      </a>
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
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(file)}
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

export default FilesPage
