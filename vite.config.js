import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { apiShimPlugin } from './dev/vite-api-shim.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), apiShimPlugin()],
})
