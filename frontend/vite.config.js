import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/casino/api': {
        target: 'http://127.0.0.1:8989',
        changeOrigin: true,
        // rewrite: (path) => path.replace(/^\/casino/, ''),
      },
      '/api': {
        target: 'http://127.0.0.1:8989',
        changeOrigin: true,
      },
    },
  },
})