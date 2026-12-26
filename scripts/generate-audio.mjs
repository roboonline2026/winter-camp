/**
 * Диктор дауысының manifest.json файлын жасайды.
 *   npm run audio                      – public/audio/kk ішіндегі дайын mp3 жазбаларды тіркейді
 *   npm run audio -- --tts elevenlabs  – жетпейтін жазбаларды дауыс қызметімен жасайды
 * mp3 ұзақтығын өлшеу үшін ffprobe (ffmpeg) керек.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { providers } from '../server/tts/index.mjs'

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined }
const root = new URL('..', import.meta.url)
const at = (p) => decodeURIComponent(new URL(p, root).pathname)
const dir = arg('--dir') ?? at('public/audio/kk'), tts = arg('--tts')
if (existsSync(at('.env'))) process.loadEnvFile(at('.env'))
if (tts && !providers[tts]) { console.error(`Белгісіз қызмет: ${tts}. Барлары: ${Object.keys(providers).join(', ')}`); process.exit(1) }

const texts = Object.assign({}, ...readdirSync(at('src/content/narration')).filter((f) => /^day-\d+\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(at(`src/content/narration/${f}`), 'utf8'))))
const provider = tts ? providers[tts]() : null
const manifest = {}, missing = []
mkdirSync(dir, { recursive: true })
for (const [id, text] of Object.entries(texts)) {
  const file = join(dir, `${id}.mp3`)
  if (!existsSync(file) && provider) { writeFileSync(file, await provider.speak(text)); console.log('+', id) }
  if (!existsSync(file)) { missing.push(id); continue }
  const duration = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString()
  manifest[id] = { file: `/audio/kk/${id}.mp3`, duration: Math.round(duration * 100) / 100 }
}
writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`Тіркелді: ${Object.keys(manifest).length}. Жазбасы жоқ: ${missing.length}${missing.length ? ` (${missing.slice(0, 6).join(', ')}${missing.length > 6 ? '…' : ''})` : ''}`)
