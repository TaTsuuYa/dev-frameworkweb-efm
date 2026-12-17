import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// the proxy sends /api to Laravel, so no CORS setup is needed in dev
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://127.0.0.1:8000' } },
})
