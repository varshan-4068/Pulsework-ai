import { useState } from 'react'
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
import api, { getApiErrorMessage } from '@/lib/api'

function AIPage() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [modelUsed, setModelUsed] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAsk = async (event) => {
    event.preventDefault()
    const trimmed = question.trim()
    if (!trimmed) {
      setErrorMessage('Please enter a question.')
      return
    }
    setErrorMessage('')
    setLoading(true)
    try {
      const res = await api.post('/ai', { question: trimmed })
      setAnswer(res.data.answer || '')
      setModelUsed(res.data.model || '')
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, 'Failed to get AI response'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <WorkspaceLayout title="AI">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ask PulseWorks AI</CardTitle>
          <CardDescription>
            Enter a question below to get a response from Gemini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAsk} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="ai-question">Question</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="ai-question"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask anything..."
                  disabled={loading}
                />
                <Button type="submit" disabled={loading}>
                  {loading ? 'Thinking...' : 'Ask'}
                </Button>
              </div>
            </div>
          </form>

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
              {modelUsed && (
                <p className="text-xs font-medium text-[var(--pw-muted)]">
                  Response ({modelUsed})
                </p>
              )}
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
