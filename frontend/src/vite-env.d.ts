/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_BACKEND_URL: string
  readonly VITE_GAZE_WS_URL: string
  readonly VITE_APP_MODE: string
  readonly VITE_EXPERIMENT_FLOW: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
