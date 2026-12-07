import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/casino': {
        target: 'http://10.5.5.14:8081',
        changeOrigin: true,
      },
    },
  },
});