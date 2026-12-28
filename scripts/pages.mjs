/** GitHub Pages үшін dist/ ішін дайындайды: зертхана файлдарының мекенжайын түзейді, әр бетке өз файлын қояды. vite build-тен кейін іске қосылады */
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const base = process.env.SITE_BASE ?? '/', dist = new URL('../dist/', import.meta.url)
const inside = (dir) => readdirSync(new URL(dir, dist), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && /\.(js|html)$/.test(e.name)).map((e) => `${e.parentPath}/${e.name}`)
let n = 0
if (base !== '/') for (const f of inside('scratch-editor/')) {
  const s = readFileSync(f, 'utf8'), r = s.replaceAll('"/scratch-editor/', `"${base}scratch-editor/`).replaceAll("'/scratch-editor/", `'${base}scratch-editor/`)
  if (r !== s) { writeFileSync(f, r); n++ }
}
if (base !== '/' && n < 2) throw new Error(`Зертхана мекенжайлары табылмады: ${n}`)
// Зертхананың өз файлдары да ескі көшірмеден ашылмауы керек
const page = new URL('scratch-editor/index.html', dist), v = Date.now().toString(36)
writeFileSync(page, readFileSync(page, 'utf8').replace(/src="(kk|main)\.js"/g, `src="$1.js?v=${v}"`))
// Нақты файлы бар бет 200 жауабымен ашылады, қалған мекенжайларды 404.html ашады
const days = [1, 2, 3, 4, 5], learn = ['algorithms', 'tools', 'uno', 'coords', 'keys', 'ifs', 'testing', 'stages', 'sounds'], paths = [...learn.map((x) => `learn/${x}`), 'creator', 'costume', 'world', 'maker/new', 'play/my', 'circuit', 'teacher/circuit', 'code/my', 'code/new', 'sprite', 'studio', ...days.flatMap((d) => [`live/${d}`, `task/${d}`, `code/camp-${d}`, `code/home-${d}`, ...[1, 2, 3, 4, 5].flatMap((r) => [`code/camp-${d}-r${r}`, `code/home-${d}-r${r}`]), `teacher/lesson/${d}`, `teacher/code/teacher-${d}`])]
for (const p of ['learn', 'maker', 'play', 'live', 'task', 'code', 'teacher/lesson', 'teacher/code']) mkdirSync(new URL(p, dist), { recursive: true })
for (const p of [...paths, '404', 'my', 'age', 'home', 'teacher', 'projects', 'settings', 'finale', 'words', 'lab', 'achievements', 'parents']) copyFileSync(new URL('index.html', dist), new URL(`${p}.html`, dist))
writeFileSync(new URL('.nojekyll', dist), '')
console.log(`GitHub Pages дайын: ${base}, ${n} файл түзелді`)
