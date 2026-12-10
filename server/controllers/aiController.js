import { GoogleGenAI } from '@google/genai'
import { eventLogger } from '../config/logger.js'
import { File, Task, User } from '../models.js'

function sanitizeAIOutput(output) {
  if (typeof output !== 'string') return ''
  return output
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/\b(?:javascript|vbscript):|data:text\/html/gi, '')
    .replace(/\r\n?/g, '\n')
    .replace(/```[^\n]*\n([\s\S]*?)```/g, '$1')
    .replace(/```/g, '')
    .replace(/`([^`\n]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/^[ \t]*(?:[-*_]){3,}[ \t]*$/gm, '')
    .replace(/^([ \t]*)[*+-][ \t]+/gm, '$1• ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** index).toFixed(1)} ${units[index]}`
}

function formatDate(value) {
  if (!value) return 'N/A'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? String(value) : date.toISOString().slice(0, 10)
}

export async function askAI(req, res) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim()
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash'
    if (!apiKey) {
      return res.status(500).json({ message: 'GEMINI_API_KEY is not configured in server/.env' })
    }

    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : ''
    if (!question) {
      return res.status(400).json({ message: 'Question is required' })
    }
    if (question.length > 4000) {
      return res.status(400).json({ message: 'Question must be 4000 characters or less' })
    }

    const isAdmin = Boolean(req.user?.isAdmin)
    const teamId = req.user?.teamId || null
    const taskFilter = isAdmin ? {} : { team: teamId }
    const fileFilter = isAdmin ? {} : { team: teamId }
    const memberFilter = isAdmin
      ? { approvalStatus: { $nin: ['pending', 'rejected'] } }
      : {
          isAdmin: { $ne: true },
          approvalStatus: { $nin: ['pending', 'rejected'] },
          team: teamId,
        }

    const [tasks, files, users] =
      !isAdmin && !teamId
        ? [[], [], []]
        : await Promise.all([
            Task.find(taskFilter).populate('team', 'name').sort({ createdAt: -1 }).lean(),
            File.find(fileFilter).populate('team', 'name').sort({ createdAt: -1 }).lean(),
            User.find(memberFilter)
              .select('-passwordHash')
              .populate('team', 'name')
              .sort({ createdAt: -1 })
              .lean(),
          ])

    const syncedAt = new Date().toISOString()
    const taskLines = tasks.slice(0, 100).map((t, idx) => {
      const desc = (t.description || '').replace(/\s+/g, ' ').slice(0, 200)
      const teamLabel = t.team?.name ? ` | Team: ${t.team.name}` : ''
      return `${idx + 1}. "${t.title}" | Status: ${t.status || 'Open'} | Priority: ${t.priority || 'Medium'} | Assignee: ${t.assignee || 'Unassigned'}${teamLabel} | Due: ${t.dueDate || 'N/A'} | Description: ${desc}`
    })
    const memberLines = users.slice(0, 100).map((u, idx) => {
      const role = u.role || (u.isAdmin ? 'Admin' : 'Member')
      const teamLabel = u.team?.name ? ` | Team: ${u.team.name}` : ''
      const base = `${idx + 1}. ${u.fullName} | Role: ${role}${teamLabel} | Email: ${u.email} | Status: ${u.status || 'Active'} | Last Login: ${formatDate(u.lastLoginAt)}`
      return isAdmin && u.reported ? `${base} | Reported: Yes (${u.reportReason || 'No reason'})` : base
    })
    const totalBytes = files.reduce((sum, f) => sum + (f.bytes || 0), 0)
    const fileLines = files.slice(0, 100).map((f, idx) => {
      const ext = f.format ? `.${f.format}` : ''
      const teamLabel = f.team?.name ? ` | Team: ${f.team.name}` : ''
      return `${idx + 1}. "${f.originalName}" | Type: ${f.resourceType || 'auto'}${ext ? ` (${ext})` : ''} | Size: ${formatBytes(f.bytes)} | Uploaded By: ${f.uploadedBy || 'workspace'}${teamLabel} | Uploaded: ${formatDate(f.createdAt)}`
    })

    const systemInstruction = [
      'You are PulseWorks AI, an intelligent workspace assistant.',
      'Answer the user using the live workspace database snapshot below (tasks, team members, and cloud files).',
      'Rules:',
      '- Base workspace-specific answers strictly on the synced database records below. Do not invent tasks, files, or team members.',
      '- If the user asks about something not present in the synced records, state clearly that it was not found in the current workspace data.',
      '- Keep answers concise, well-structured, and actionable.',
      '- Respond in clean plain text only. Do NOT use Markdown formatting (no **, __, #, backticks, or HTML tags); use simple line breaks and plain dashes or bullets.',
      `- Today's date (UTC): ${syncedAt.slice(0, 10)}.`,
      `- Signed-in user: ${req.user?.fullName || 'Workspace User'} (${req.user?.email || 'unknown'}, ${isAdmin ? 'Admin' : 'Member'}).`,
      '',
      `=== TASKS (${tasks.length} total) ===`,
      taskLines.length > 0 ? taskLines.join('\n') : 'No tasks in database.',
      '',
      `=== TEAM MEMBERS (${users.length} total) ===`,
      memberLines.length > 0 ? memberLines.join('\n') : 'No team members in database.',
      '',
      `=== CLOUD FILES (${files.length} total, ${formatBytes(totalBytes)} combined) ===`,
      fileLines.length > 0 ? fileLines.join('\n') : 'No files in database.',
    ].join('\n')

    const ai = new GoogleGenAI({ apiKey })
    const result = await ai.models.generateContent({
      model,
      contents: question,
      config: { systemInstruction },
    })

    res.json({
      answer: sanitizeAIOutput(result.text || ''),
      model,
      context: {
        tasks: tasks.length,
        files: files.length,
        members: users.length,
        syncedAt,
      },
    })
  } catch (err) {
    eventLogger.error(`AI error: ${err.message}`)
    res.status(500).json({ message: 'Failed to generate AI response' })
  }
}
