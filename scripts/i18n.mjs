/**
 * Екі тіл. Кодта мәтін қазақша жазылады, осы файл әр қазақша жолды құрастыру кезінде __t(...) шақыруына айналдырады,
 * ал __t оның орысшасын src/i18n/ru.json сөздігінен алады. Сөздікте жоқ жол қазақша қалады (tests/i18n.test.ts соны ұстайды).
 * Үлгі жолдар: `${n}-күн` → "{0}-күн". Орысшада {0}, {1} орнын ауыстыруға болады.
 */
import { parseSync } from 'vite'
import { readdirSync, readFileSync, statSync } from 'node:fs'

const CYR = /[\u0400-\u04FF]/
/** JSX мәтініндегі бос орынды React сияқты жинайды */
const jsxText = (raw) => {
  const L = raw.split(/\r?\n/)
  return L.map((l, i) => { let s = l.replace(/\t/g, ' '); if (i) s = s.replace(/^ +/, ''); if (i < L.length - 1) s = s.replace(/ +$/, ''); return s }).filter(Boolean).join(' ')
}
const ENT = { '&nbsp;': '\u00a0', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"' }
const decode = (s) => s.replace(/&\w+;/g, (e) => ENT[e] ?? e)

const keep = new Set(['TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSInstantiationExpression'])

export function scan(code, file) {
  const { program, errors } = parseSync(file, code)
  if (errors.length) throw new Error(`${file}: ${errors[0].message}`)
  const keys = []
  /** [from, to) аралығын аударылған түрінде қайтарады */
  const render = (nodes, from, to) => {
    const edits = nodes.flatMap(visit).sort((a, b) => a.from - b.from)
    let out = '', at = from
    for (const e of edits) { out += code.slice(at, e.from) + e.text; at = e.to }
    return out + code.slice(at, to)
  }
  const call = (key, args = []) => { keys.push(key); return `__t(${[JSON.stringify(key), ...args].join(', ')})` }
  const visit = (n, p) => {
    if (!n || typeof n !== 'object') return []
    if (Array.isArray(n)) return n.flatMap((x) => visit(x, p))
    if (typeof n.type !== 'string' || (n.type.startsWith('TS') && !keep.has(n.type)) || n.type === 'ImportDeclaration') return []
    const at = (text) => [{ from: n.start, to: n.end, text }]
    if (n.type === 'Literal') {
      if (typeof n.value !== 'string' || !CYR.test(n.value)) return []
      return at(p?.type === 'JSXAttribute' ? `{${call(n.value)}}` : call(n.value))
    }
    if (n.type === 'TaggedTemplateExpression') return visit(n.quasi.expressions, n)
    if (n.type === 'TemplateLiteral') {
      const parts = n.quasis.map((q) => q.value.cooked)
      if (!parts.some((x) => CYR.test(x))) return visit(n.expressions, n)
      return at(call(parts.reduce((a, x, i) => a + (i ? `{${i - 1}}` : '') + x, ''), n.expressions.map((e) => render([e], e.start, e.end))))
    }
    if (n.type === 'JSXText') {
      if (!CYR.test(n.value)) return []
      const raw = code.slice(n.start, n.end), full = decode(jsxText(raw)), key = full.trim(), i = full.indexOf(key), a = full.slice(0, i), b = full.slice(i + key.length)
      return at(`{${a ? `${JSON.stringify(a)} + ` : ''}${call(key)}${b ? ` + ${JSON.stringify(b)}` : ''}${'\n'.repeat(raw.split('\n').length - 1)}}`)
    }
    // {кілт: мән} ішіндегі кілттің аты аударылмайды
    if (n.type === 'Property' && !n.computed) return n.shorthand ? (n.value.type === 'AssignmentPattern' ? visit(n.value.right, n.value) : []) : visit(n.value, n)
    return Object.entries(n).flatMap(([k, v]) => (k === 'type' || k === 'parent' || k === 'typeAnnotation' ? [] : visit(v, n)))
  }
  const out = render(program.body, 0, code.length)
  return { keys, code: () => out }
}
const skip = /[\\/](i18n|promo)[\\/]/
export const translate = () => ({
  name: 'kk-ru', enforce: 'pre',
  transform(code, id) {
    const file = id.split('?')[0]
    if (!/[\\/]src[\\/].*\.tsx?$/.test(file) || skip.test(file) || !CYR.test(code)) return
    const r = scan(code, file)
    return r.keys.length ? { code: `import { t as __t } from '@/i18n';${r.code()}`, map: null } : undefined
  },
})
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : [p] })
/** Барлық аударылатын жол, файлымен бірге */
export const allKeys = (root = 'src') => walk(root).filter((f) => /\.tsx?$/.test(f) && !skip.test(f)).map((f) => ({ file: f, keys: [...new Set(scan(readFileSync(f, 'utf8'), f).keys)] })).filter((x) => x.keys.length)
