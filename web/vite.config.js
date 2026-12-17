import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em desenvolvimento, /api é encaminhado ao Flask: navegador e API ficam na mesma
// origem, então o cookie de sessão (httpOnly) funciona sem CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: process.env.VITE_API_PROXY || 'http://127.0.0.1:7000', changeOrigin: true },
    },
  },
})
