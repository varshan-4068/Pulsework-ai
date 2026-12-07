import { useState } from 'react'
import { WorkspaceLayout } from '@/components/Layout'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckSquareIcon,
  Input,
  Label,
  UploadCloudIcon,
  UsersIcon,
} from '@/components/UI'
import api, { getApiErrorMessage, sanitizeAIOutput } from '@/helpers'

const QUICK_PROMPTS = [
  'Summarize open and high-priority tasks.',
  'Who is on the team and what tasks are assigned to each member?',
  'List all uploaded cloud files and who uploaded them.',
  'Which tasks are due soon or still incomplete?',
]

function AIPage({
  tasks = [],
  members = [],
  files = [],
  dbError = '',
  onRefreshWorkspace,
}) {
  const [question, setQuestion] = useState('')
  const [questionError, setQuestionError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [answer, setAnswer] = useState('')
  const [modelUsed, setModelUsed] = useState('')
  const [syncedContext, setSyncedContext] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [isSyncing, setIsSyncing] = useState(false)

  async function askQuestion(questionText) {
    const trimmed = questionText.trim()
    if (!trimmed) {
      setQuestionError('Please enter a question.')
      return
    }
    if (trimmed.length > 4000) {
      setQuestionError('Question must be 4000 characters or less')
      return
    }
    setQuestionError('')
    setErrorMessage('')
    setIsSubmitting(true)
    try {
      const res = await api.post('/ai', { question: trimmed })
      setAnswer(sanitizeAIOutput(res.data?.answer || ''))
      setModelUsed(typeof res.data?.model === 'string' ? res.data.model : '')
      setSyncedContext(res.data?.context || null)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to get AI response'))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    await askQuestion(question)
  }

  async function handleQuickPrompt(prompt) {
    if (isSubmitting) return
    setQuestion(prompt)
    await askQuestion(prompt)
  }

  async function handleRefreshSync() {
    if (!onRefreshWorkspace || isSyncing) return
    setIsSyncing(true)
    try {
      await onRefreshWorkspace()
    } finally {
      setIsSyncing(false)
    }
  }

  const openTasksCount = tasks.filter((t) => (t.status || 'Open') !== 'Completed').length
  const activeMembersCount = members.filter((m) => (m.status || 'Active') === 'Active').length

  const contextItems = [
    { label: 'Tasks Synced', value: `${tasks.length} (${openTasksCount} active)`, icon: CheckSquareIcon },
    { label: 'Team Members', value: `${members.length} (${activeMembersCount} active)`, icon: UsersIcon },
    { label: 'Cloud Files', value: `${files.length} total`, icon: UploadCloudIcon },
  ]

  return (
    <WorkspaceLayout title="AI">
      {dbError && (
        <div
          role="alert"
          className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-4 py-3 text-sm text-[var(--pw-danger)]"
        >
          {dbError}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-lg">Ask PulseWorks AI</CardTitle>
            <CardDescription>
              Ask questions grounded in your live tasks, cloud files, and team members synced from the database.
            </CardDescription>
          </div>
          {onRefreshWorkspace && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRefreshSync}
              disabled={isSyncing}
            >
              {isSyncing ? 'Syncing...' : 'Sync DB'}
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {contextItems.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-lg border border-[var(--pw-border)] bg-[var(--pw-bg)] px-3.5 py-2.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--pw-surface-alt)] text-[var(--pw-primary)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--pw-muted)]">{item.label}</p>
                    <p className="truncate text-sm font-semibold text-[var(--pw-text)]">{item.value}</p>
                  </div>
                </div>
              )
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div className="space-y-2">
              <Label htmlFor="ai-question">Question</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="ai-question"
                  placeholder="Ask about tasks, team members, or uploaded files..."
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(questionError)}
                />
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Thinking...' : 'Ask'}
                </Button>
              </div>
              {questionError && (
                <p className="text-xs font-medium text-[var(--pw-danger)]">
                  {questionError}
                </p>
              )}
            </div>
          </form>

          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isSubmitting}
                onClick={() => handleQuickPrompt(prompt)}
                className="rounded-full border border-[var(--pw-border)] bg-[var(--pw-surface-alt)] px-3 py-1 text-xs font-medium text-[var(--pw-muted)] transition-colors hover:border-[var(--pw-primary)]/40 hover:text-[var(--pw-text)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-[var(--pw-danger)]/40 bg-[var(--pw-danger)]/10 px-3 py-2 text-sm text-[var(--pw-danger)]"
            >
              {errorMessage}
            </div>
          )}

          {answer && (
            <div className="space-y-2 rounded-xl border border-[var(--pw-border)] bg-[var(--pw-bg)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {modelUsed && (
                  <p className="text-xs font-medium text-[var(--pw-muted)]">
                    Response ({modelUsed})
                  </p>
                )}
                {syncedContext && (
                  <p className="text-xs text-[var(--pw-muted)]">
                    Synced from DB: {syncedContext.tasks} tasks · {syncedContext.members} members · {syncedContext.files} files
                  </p>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm text-[var(--pw-text)]">
                {answer}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </WorkspaceLayout>
  )
}

export default AIPage
