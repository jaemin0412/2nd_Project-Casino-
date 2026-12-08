import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'CASINO_')
  const target = env.CASINO_BACKEND_URL || 'http://127.0.0.1:8081'

  return {
    plugins: [vue()],
    server: {
      port: 5173,
      proxy: {
        '/casino/api': { target, changeOrigin: true },
        '/api': { target, changeOrigin: true },
      },
    },
  }
})