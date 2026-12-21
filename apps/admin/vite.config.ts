import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'API_PROXY_')
  const sharedEnv = loadEnv(mode, resolve(import.meta.dirname, '../..'), 'GOOGLE_CLIENT_ID')

  return {
    plugins: [react()],
    define: {
      'import.meta.env.VITE_GOOGLE_CLIENT_ID': JSON.stringify(sharedEnv.GOOGLE_CLIENT_ID ?? ''),
    },
    server: {
      headers: {
        'Referrer-Policy': 'no-referrer-when-downgrade',
      },
      proxy: {
        '/api': {
          target: env.API_PROXY_TARGET,
          changeOrigin: true,
        },
      },
    },
  }
})
