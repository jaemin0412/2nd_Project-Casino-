import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(() => {
  const apiTarget = 'http://127.0.0.1:8081'
  const socketTarget = 'http://127.0.0.1:3001'

  return {
    plugins: [vue()],
    server: {
      port: 5173,
      allowedHosts: ['cash-no.duckdns.org'],
      proxy: {
        '/casino/api': {
          target: apiTarget,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('origin')
            })
          },
        },
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.removeHeader('origin')
            })
          },
        },
        '/casino/voice': {
          target: socketTarget,
        },
        '/socket.io': {
          target: socketTarget,
          ws: true,
          changeOrigin: true,
        },
      },
    },
  }
})