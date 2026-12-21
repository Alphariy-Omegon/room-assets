import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },

  server: {
    host: process.env.VITE_HOST ?? '127.0.0.1',
    port: 5173,
    strictPort: true,

    watch: {
      usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',
    },

    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
      '/openapi.json': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
})
