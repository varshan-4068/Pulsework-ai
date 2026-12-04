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

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .join(' ')
}

export function getApiErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback
}

export default api
