import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { hirehubDocsPlugin } from './vite.docsPlugin.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const isGitHubPages = process.env.GITHUB_PAGES === 'true'
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = process.env.VITE_API_URL ?? env.VITE_API_URL
  let normalizedApiUrl = apiUrl?.trim()

  if (isGitHubPages) {
    if (!normalizedApiUrl) {
      throw new Error('GitHub Pages builds require VITE_API_URL to point to the deployed API.')
    }

    let parsedApiUrl
    try {
      parsedApiUrl = new URL(normalizedApiUrl)
    } catch {
      throw new Error('VITE_API_URL must be an absolute HTTP(S) URL for GitHub Pages builds.')
    }

    if (
      !['http:', 'https:'].includes(parsedApiUrl.protocol) ||
      parsedApiUrl.username ||
      parsedApiUrl.password ||
      parsedApiUrl.search ||
      parsedApiUrl.hash ||
      parsedApiUrl.hostname === 'localhost' ||
      parsedApiUrl.hostname.endsWith('.localhost') ||
      /^127(?:\.\d{1,3}){3}$/.test(parsedApiUrl.hostname) ||
      parsedApiUrl.hostname === '[::1]' ||
      parsedApiUrl.hostname === '0.0.0.0' ||
      parsedApiUrl.hostname.endsWith('.github.io') ||
      parsedApiUrl.hostname === 'github.io'
    ) {
      throw new Error('VITE_API_URL must be a deployed HTTP(S) API URL, not a local or GitHub Pages URL.')
    }

    normalizedApiUrl = normalizedApiUrl.replace(/\/+$/, '')
  }

  return {
    base: isGitHubPages ? '/HireHub-vvitu/' : '/',
    plugins: [
      react({
        jsxImportSource: '@emotion/react',
      }),
      hirehubDocsPlugin(),
    ],
    optimizeDeps: {
      include: [
        '@emotion/react',
        '@emotion/styled',
        '@mui/material',
        '@mui/lab',
        '@mui/material/Tooltip',
      ],
    },
    resolve: {
      dedupe: ['@emotion/react', '@emotion/styled'],
    },
    server: {
      port: 5173,
      strictPort: false, // Allow fallback ports if 5173 is in use
    },
  }
})
