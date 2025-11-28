import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    logLevel: 'info',
    clearScreen: false,
    server: {
        host: true,
        strictPort: false,
        proxy: {
            '/api': {
                target: 'http://localhost:8002',
                changeOrigin: true,
            },
            '/ws': {
                target: 'ws://localhost:8002',
                ws: true,
            }
        }
    }
})
