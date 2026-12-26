/**
 * Зертхананың редакторын дайындайды: ашық кодты @scratch/scratch-gui пакетін жүктеп, public/scratch-editor/vendor ішіне салады.
 * Нұсқасы мен бақылау қосындысы бекітілген. Нәтижесі git-ке қосылмайды, әр құрастыруда осы скрипт жасайды.
 * Лицензиясы AGPL-3.0: төмендегі өзгерістер сайтпен бірге ашық болуы керек.
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const VERSION = '16.1.0'
const URL_ = `https://registry.npmjs.org/@scratch/scratch-gui/-/scratch-gui-${VERSION}.tgz`
const SHA512 = '+F9KmPYn+oooAOCiNR6Z/zPIe3a3v/tmTuxHEYEVH53/YrTksq/QRD/427qAUOTdX4UpYW3jgqnUVvyhydrUIQ=='
/** Scratch қорының тауар белгілері: мысық, Гобо, Пико және басқалары */
const MARKS = /^(cat|gobo|pico|nano|tera|giga)\b/i

const out = fileURLToPath(new URL('../public/scratch-editor/vendor', import.meta.url))
const stamp = createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url), 'utf8').replace(/\r/g, '')).digest('hex')
const mark = join(out, '.stamp')
if (existsSync(mark) && readFileSync(mark, 'utf8') === stamp) process.exit(0)

const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`Редакторда күтілген жер табылмады: ${a}`); return s.replace(a, () => b) }
/** i орнындағы { жақшасының жұбы (жол ішіндегі жақшалар есепке алынбайды) */
function closing(s, i) {
  for (let d = 0, q = ''; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '\\') i++; else if (c === q) q = '' } else if (c === '"' || c === "'" || c === '`') q = c
    else if (c === '{') d++
    else if (c === '}' && !--d) return i
  }
  throw new Error('Жақша жабылмаған')
}
/** Аударма тізімінің соңына public/scratch-editor/kk.js ішіндегі жолдарды қосады */
function extend(s, start, name) {
  if (s.split(start).length !== 2) throw new Error(`Аударма табылмады: ${start}`)
  const end = closing(s, s.indexOf(start) + 3)
  return `${s.slice(0, end)},...globalThis.LAB_KK.${name}${s.slice(end)}`
}
/** Кітапханадағы белгілі кейіпкерлерді алып тастайды */
function cleanLibraries(s) {
  const head = "JSON.parse('[{\"name\":\""
  let r = '', at = 0, i, n = 0
  while ((i = s.indexOf(head, at)) >= 0) {
    const from = i + 12; let j = from
    while (s[j] !== "'") j += s[j] === '\\' ? 2 : 1
    const text = s.slice(from, j).replace(/\\(['\\])/g, '$1'), list = JSON.parse(text), kept = list.filter((x) => !MARKS.test(x.name))
    n += list.length - kept.length
    r += s.slice(at, i) + `JSON.parse(${JSON.stringify(JSON.stringify(kept))}`; at = j + 1
  }
  if (!n) throw new Error('Кітапхана табылмады')
  return r + s.slice(at)
}

const tmp = mkdtempSync(join(tmpdir(), 'lab-editor-'))
try {
  console.log('Зертхана редакторы жүктеліп жатыр…')
  const res = await fetch(URL_)
  if (!res.ok) throw new Error(`Жүктелмеді: ${res.status}`)
  const tgz = Buffer.from(await res.arrayBuffer())
  if (createHash('sha512').update(tgz).digest('base64') !== SHA512) throw new Error('Бақылау қосындысы сәйкес емес')
  writeFileSync(join(tmp, 'p.tgz'), tgz)
  execFileSync('tar', ['-xzf', 'p.tgz', 'package/dist', 'package/LICENSE', 'package/TRADEMARK'], { cwd: tmp })
  const dist = join(tmp, 'package', 'dist')
  let js = readFileSync(join(dist, 'scratch-gui-standalone.js'), 'utf8')
  js = once(js, '__webpack_require__.p="/"', '__webpack_require__.p="/scratch-editor/vendor/"')
  // Файл жүктейтін фондық бөлік пен бет тану модельдерінің орны
  js = once(js, '__nested_webpack_require_105631__.p="/"', '__nested_webpack_require_105631__.p="/scratch-editor/vendor/"')
  js = once(js, 'solutionPath:"/chunks/mediapipe', 'solutionPath:"/scratch-editor/vendor/chunks/mediapipe')
  js = extend(js, 'kk:{CONTROL_FOREVER:', 'blocks')
  js = extend(js, 'kk:{"gui.alerts.lostPeripheralConnection"', 'interface')
  js = cleanLibraries(js).replace(/\n?\/\/# sourceMappingURL=.*$/, '')

  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'editor.js'), js)
  // Оқулық суреттері мен логотиптер керек емес: тек редактордың өзі сұрайтын файлдар көшіріледі
  const copy = (dir, ok) => {
    for (const e of readdirSync(join(dist, dir), { withFileTypes: true })) {
      const p = dir ? `${dir}/${e.name}` : e.name
      if (e.isDirectory()) copy(p, ok)
      else if (ok(p, e.name)) { mkdirSync(join(out, dir), { recursive: true }); copyFileSync(join(dist, p), join(out, p)) }
    }
  }
  copy('chunks', (_, n) => !/\.map$|-steps\./.test(n))
  copy('static', (p, n) => !p.startsWith('static/assets') || /\.js$/.test(n) || (js.includes(n) && !/\.gif$|logo/.test(n)))
  for (const e of readdirSync(dist)) if (/\.hex$|^extension-worker\.js$/.test(e)) copyFileSync(join(dist, e), join(out, e))
  copyFileSync(join(dist, 'scratch-gui-standalone.js.LICENSE.txt'), join(out, 'THIRD-PARTY.txt'))
  copyFileSync(join(tmp, 'package/LICENSE'), join(out, 'LICENSE.txt')); copyFileSync(join(tmp, 'package/TRADEMARK'), join(out, 'TRADEMARK.txt'))
  writeFileSync(mark, stamp)
  console.log('Зертхана редакторы дайын.')
} finally { rmSync(tmp, { recursive: true, force: true }) }
