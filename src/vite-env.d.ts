/// <reference types="vite/client" />

/**
 * Vite 环境变量（见 https://vitejs.dev/guide/env-and-mode.html ）
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_GEO_API_KEY?: string
  readonly VITE_GEO_API_KEY_HEADER?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
