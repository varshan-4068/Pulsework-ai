import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function cspHashPlugin() {
  let isServe = false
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
        const connectSrc = isServe ? "'self' ws://localhost:* http://localhost:5000" : "'self'"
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

export default defineConfig({
  plugins: [react(), tailwindcss(), cspHashPlugin()],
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
})
