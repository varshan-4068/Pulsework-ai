import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getApiErrorMessage(error, fallback) {
  return error?.response?.data?.message || error?.message || fallback
}

export default api
