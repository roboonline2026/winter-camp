import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import { translate } from './scripts/i18n.mjs'

export default defineConfig({
  // GitHub Pages сайтты /репо-аты/ ішінде ашады, басқа жерде түбірден
  base: process.env.SITE_BASE ?? '/',
  define: { __BUILD__: JSON.stringify(Date.now().toString(36)) },
  plugins: [translate(), react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5180 },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
})
