import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    // The voice model runtime is loaded on demand and emits one 578 KB JS chunk
    // (about 164 KB gzipped). Keep a warning margin above that known lazy chunk.
    chunkSizeWarningLimit: 600,
  },
})
