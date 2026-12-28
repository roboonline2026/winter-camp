/** GitHub Pages үшін dist/ ішін дайындайды: зертхана файлдарының мекенжайын түзейді, әр бетке өз файлын қояды. vite build-тен кейін іске қосылады */
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const base = process.env.SITE_BASE ?? '/', dist = new URL('../dist/', import.meta.url)
const inside = (dir) => readdirSync(new URL(dir, dist), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && /\.(js|html)$/.test(e.name)).map((e) => `${e.parentPath}/${e.name}`)
let n = 0
if (base !== '/') for (const f of inside('scratch-editor/')) {
  const s = readFileSync(f, 'utf8'), r = s.replaceAll('"/scratch-editor/', `"${base}scratch-editor/`).replaceAll("'/scratch-editor/", `'${base}scratch-editor/`)
  if (r !== s) { writeFileSync(f, r); n++ }
}
if (base !== '/' && n < 2) throw new Error(`Зертхана мекенжайлары табылмады: ${n}`)
// Нақты файлы бар бет 200 жауабымен ашылады, қалған мекенжайларды 404.html ашады
for (const p of ['404', 'my', 'age', 'home', 'teacher', 'projects', 'settings', 'finale', 'words', 'lab', 'achievements', 'parents']) copyFileSync(new URL('index.html', dist), new URL(`${p}.html`, dist))
writeFileSync(new URL('.nojekyll', dist), '')
console.log(`GitHub Pages дайын: ${base}, ${n} файл түзелді`)
