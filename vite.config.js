import crypto from 'node:crypto'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function getConnectSrcOrigins(apiUrl) {
  if (!apiUrl) return []
  try {
    const parsed = new URL(apiUrl)
    const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:'
    return [parsed.origin, `${wsProtocol}//${parsed.host}`]
  } catch {
    return []
  }
}

function cspHashPlugin(mode) {
  let isServe = false
  const env = loadEnv(mode, __dirname, 'VITE_')
  const apiUrl = (process.env.VITE_API_URL || env.VITE_API_URL || '').trim()
  const extraConnectSrc = getConnectSrcOrigins(apiUrl)

  return {
    name: 'csp-hash-plugin',
    configResolved(config) {
      isServe = config.command === 'serve'
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const scriptHashes = []
        const inlineScriptRe = /<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi
        for (const match of html.matchAll(inlineScriptRe)) {
          const content = match[1]
          if (content.trim()) {
            const hash = crypto.createHash('sha256').update(content, 'utf8').digest('base64')
            scriptHashes.push(`'sha256-${hash}'`)
          }
        }
        const scriptSrc = ["'self'", ...scriptHashes].join(' ')
        const connectSrcList = isServe
          ? ["'self'", 'ws://localhost:*', 'http://localhost:5000', ...extraConnectSrc]
          : ["'self'", ...extraConnectSrc]
        const connectSrc = [...new Set(connectSrcList)].join(' ')
        const policy = [
          "default-src 'self'",
          `script-src ${scriptSrc}`,
          "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
          "font-src 'self' https://fonts.gstatic.com",
          "img-src 'self' https://res.cloudinary.com data:",
          `connect-src ${connectSrc}`,
          "object-src 'none'",
          "base-uri 'self'",
        ].join('; ')

        const metaTag = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`
        return html.replace('<head>', `<head>\n    ${metaTag}`)
      },
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), cspHashPlugin(mode)],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
}))
