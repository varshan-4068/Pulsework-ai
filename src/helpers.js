import { createContext, useContext, useEffect, useState } from 'react'
import axios from 'axios'

const TOKEN_KEY = 'pw-token'
const USER_KEY = 'pw-user'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw && getToken() ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

const rawApiOrigin = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

export const SOCKET_URL = rawApiOrigin || undefined

const api = axios.create({
  baseURL: rawApiOrigin ? `${rawApiOrigin}/api` : '/api',
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default api

export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
}

export function getApiErrorMessage(error, fallback) {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.response?.status === 413) {
    return 'File size limit exceeded. Maximum allowed file size is 10 MB.'
  }
  return error?.message || fallback
}

export const NotificationContext = createContext({
  notifications: [],
  unreadCount: 0,
  latestToast: null,
  dismissToast: () => {},
  markAsRead: () => {},
  markAllAsRead: () => {},
  clearAll: () => {},
})

export function useNotifications() {
  return useContext(NotificationContext)
}

const PASSWORD_RULES = [
  { id: 'minLength', label: '8+ characters', test: (v) => v.length >= 8 },
  { id: 'uppercase', label: 'Uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { id: 'lowercase', label: 'Lowercase letter', test: (v) => /[a-z]/.test(v) },
  { id: 'number', label: 'Number', test: (v) => /[0-9]/.test(v) },
  { id: 'special', label: 'Special character', test: (v) => /[^A-Za-z0-9]/.test(v) },
]

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) return 'Password must be at least 8 characters'
  if (password.length > 128) return 'Password must be 128 characters or less'
  if (!/[A-Z]/.test(password)) return 'Password must include an uppercase letter'
  if (!/[a-z]/.test(password)) return 'Password must include a lowercase letter'
  if (!/[0-9]/.test(password)) return 'Password must include a number'
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include a special character'
  return ''
}

export function evaluatePasswordStrength(password = '') {
  const value = typeof password === 'string' ? password : ''
  const checks = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    passed: rule.test(value),
  }))
  const passedCount = checks.filter((c) => c.passed).length

  if (!value) return { passedCount: 0, label: '', tone: 'muted', checks }
  if (passedCount <= 2) return { passedCount, label: 'Weak', tone: 'danger', checks }
  if (passedCount === 3) return { passedCount, label: 'Fair', tone: 'warning', checks }
  if (passedCount === 4) return { passedCount, label: 'Good', tone: 'accent', checks }
  return { passedCount, label: 'Strong', tone: 'success', checks }
}

export function sanitizeAIOutput(output) {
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

const WINDOW_MS = 15 * 60 * 1000
const MAX_ATTEMPTS = 5

function readRateLimit(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return { count: 0, blockedUntil: 0, windowStart: 0 }
    const parsed = JSON.parse(raw)
    return {
      count: Number(parsed.count) || 0,
      blockedUntil: Number(parsed.blockedUntil) || 0,
      windowStart: Number(parsed.windowStart) || 0,
    }
  } catch {
    return { count: 0, blockedUntil: 0, windowStart: 0 }
  }
}

function writeRateLimit(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    return
  }
}

function formatDuration(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  if (mins <= 0) return `${secs}s`
  return `${mins}m ${String(secs).padStart(2, '0')}s`
}

export function useAuthRateLimit(storageKey) {
  const [blockedUntil, setBlockedUntil] = useState(() => {
    const saved = readRateLimit(storageKey)
    return saved.blockedUntil > Date.now() ? saved.blockedUntil : 0
  })
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!blockedUntil || blockedUntil <= Date.now()) return undefined
    const timer = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= blockedUntil) {
        setBlockedUntil(0)
        writeRateLimit(storageKey, { count: 0, blockedUntil: 0, windowStart: 0 })
      }
    }, 1000)
    return () => clearInterval(timer)
  }, [blockedUntil, storageKey])

  const remainingSeconds = blockedUntil > now ? Math.ceil((blockedUntil - now) / 1000) : 0

  function recordFailure() {
    const current = Date.now()
    const saved = readRateLimit(storageKey)
    const inWindow = saved.windowStart && current - saved.windowStart < WINDOW_MS
    const nextCount = inWindow ? saved.count + 1 : 1
    const windowStart = inWindow ? saved.windowStart : current

    if (nextCount >= MAX_ATTEMPTS) {
      const until = current + WINDOW_MS
      writeRateLimit(storageKey, { count: nextCount, blockedUntil: until, windowStart })
      setNow(current)
      setBlockedUntil(until)
      return true
    }

    writeRateLimit(storageKey, { count: nextCount, blockedUntil: 0, windowStart })
    return false
  }

  function recordRateLimitResponse(error) {
    const current = Date.now()
    const retryHeader =
      error?.response?.headers?.['retry-after'] ||
      error?.response?.headers?.['ratelimit-reset']
    const parsedSeconds = Number(retryHeader)
    const waitMs = Number.isFinite(parsedSeconds) && parsedSeconds > 0 ? parsedSeconds * 1000 : WINDOW_MS
    const until = current + waitMs
    writeRateLimit(storageKey, { count: MAX_ATTEMPTS, blockedUntil: until, windowStart: current })
    setNow(current)
    setBlockedUntil(until)
  }

  function resetAttempts() {
    writeRateLimit(storageKey, { count: 0, blockedUntil: 0, windowStart: 0 })
    setBlockedUntil(0)
  }

  return {
    isRateLimited: remainingSeconds > 0,
    remainingSeconds,
    formattedRemaining: formatDuration(remainingSeconds),
    recordFailure,
    recordRateLimitResponse,
    resetAttempts,
  }
}
