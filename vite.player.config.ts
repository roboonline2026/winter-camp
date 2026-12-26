import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Баланың жүктеп алатын ойынына салынатын ойнатқыш: public/player/player.js */
export default defineConfig({
  plugins: [react()], publicDir: false,
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { outDir: 'public/player', emptyOutDir: true, lib: { entry: 'src/player.tsx', formats: ['iife'], name: 'GeniusPlayer', fileName: () => 'player.js' } },
})
