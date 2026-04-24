import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 本地后端若占用 8080，可：GEO_AGENT_BACKEND=http://127.0.0.1:8082 npm run dev
const backendTarget = process.env.GEO_AGENT_BACKEND || 'http://127.0.0.1:8080'

// https://vite.dev/config/
// 环境变量：.env / .env.[mode] 中 VITE_* 会注入 import.meta.env（见 Vite 文档 env-and-mode）
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': {
        target: backendTarget,
        changeOrigin: true,
      },
    },
  },
})
