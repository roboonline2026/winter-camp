// Телефонды қолға ұстап көрсететін төрт экранды бөлек-бөлек сайт етіп жинайды: node scripts/build-promo.mjs → dist-promo/
import { build } from 'vite'
import { cpSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url)), sites = [['oiyn', 'Менің ойыным'], ['keiipker', 'Менің кейіпкерім'], ['zerthana', '3D зертхана'], ['bes-kun', 'Бес күн']]
process.chdir(root)
rmSync('dist-promo', { recursive: true, force: true })
for (const [i, [name, title]] of sites.entries()) {
  const out = `dist-promo/genius-lab-${name}`
  // Телефонның басты экранына қосып ашса, браузердің жолағы көрінбейді
  const head = `<title>${title}</title><meta name="robots" content="noindex" /><meta name="apple-mobile-web-app-capable" content="yes" /><meta name="mobile-web-app-capable" content="yes" /><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" /><meta name="apple-mobile-web-app-title" content="${title}" /><link rel="apple-touch-icon" href="/brand/mark.png" /><link rel="manifest" href="/app.webmanifest" />`
  await build({ root, publicDir: false, logLevel: 'warn', define: { 'import.meta.env.VITE_PROMO': JSON.stringify(`${i + 1}`) }, build: { outDir: out, chunkSizeWarningLimit: 3000 },
    plugins: [{ name: 'promo', transformIndexHtml: { order: 'pre', handler: (h) => h.replace('/src/main.tsx', '/src/promo/main.tsx').replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover, user-scalable=no"').replace(/<title>.*<\/title>/, head) } }] })
  cpSync('public/brand', `${out}/brand`, { recursive: true })
  if (i > 1) cpSync('public/models', `${out}/models`, { recursive: true })
  writeFileSync(`${out}/app.webmanifest`, JSON.stringify({ name: title, short_name: title, start_url: '/', display: 'fullscreen', orientation: 'portrait', background_color: '#10205C', theme_color: '#10205C', icons: [{ src: '/brand/mark.png', sizes: 'any', type: 'image/png' }] }))
  writeFileSync(`${out}/vercel.json`, JSON.stringify({ framework: null, buildCommand: null, installCommand: null, outputDirectory: '.', headers: [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'X-Content-Type-Options', value: 'nosniff' }] }] }))
}
