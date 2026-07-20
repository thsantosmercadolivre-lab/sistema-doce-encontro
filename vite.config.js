import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // caminho relativo pra funcionar em qualquer subpasta (GitHub Pages serve em /repo/)
  base: './',
  server: { port: 5183, host: true },
})
