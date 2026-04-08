import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    historyApiFallback: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      '/auth': {
        target: 'http://localhost:8000',
        changeOrigin: true
      },
      '/urls': {
        target: 'http://localhost:8000',
        changeOrigin: true
      },
      '/health': {
        target: 'http://localhost:8000',
        changeOrigin: true
      },
      // Proxy short codes: matches alphanumeric paths like /ZE6zOlzv
      // Excludes: /, /@vite, /@react, /login, /register, /dashboard, /stats
      '^/[a-zA-Z0-9_-]+$': {
        target: 'http://localhost:8000',
        changeOrigin: true
      }
    }
  }
})