import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    build: {
        outDir: 'dist',
        assetsDir: 'assets'
    },
    server: {
        host: "0.0.0.0",
        port: 5173,
        proxy: {
            '/.netlify/functions': {
                target: process.env.VITE_DEV_FUNCTIONS_TARGET || 'https://updates.virtualstreets.org',
                changeOrigin: true,
                secure: true,
            },
        },
        fs: {
            // Keep local source extracts out of the dev server, including on the LAN.
            deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/year-in-review/*/raw/**']
        }
    },
    publicDir: 'public'
})
