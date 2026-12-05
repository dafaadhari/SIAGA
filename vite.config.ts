import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // supaya bisa dibuka dari HP di jaringan yang sama (kamera/GPS tetap butuh HTTPS di HP)
    host: true,
  },
})
