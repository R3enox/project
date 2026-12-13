import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Lets extra dev servers (see .claude/launch.json) use their own cache and lock
  // instead of sharing node_modules/.vite with the main dev server.
  cacheDir: process.env.DEV_CACHE_DIR || 'node_modules/.vite',
})
