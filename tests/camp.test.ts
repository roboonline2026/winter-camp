import { expect, test } from 'vitest'
import { type Blk, stacksOf, toSb3 } from '@/content/blocks'
import { camp, labUrl } from '@/content/camp'
import { DOOR, KEY_AT, mazes, START } from '@/content/mazes'
import { type Facts, type Node, scriptOf } from '@/content/script'
import { start } from '@/engine/circuit/sim'
import { lessons } from '@/content/days'
import { merge, today } from '@/app/camp'
import { cleanCode, showCode, zoomLink } from '@/app/cloud'

test.each(camp)('$id-күн: 5 қадам, 3 талап', (d) => {
  expect(d.steps).toHaveLength(5); expect(d.home.must).toHaveLength(3)
  d.home.practice.forEach((p) => expect(p.to === '/lab' || p.to.replace('/learn/', '') in lessons).toBe(true))
})
test('Бүгінгі күн – ашылғандардың соңғысы', () => { expect(today([1, 3, 2])).toBe(3); expect(today([])).toBe(0) })
test('Эфир мен үй жобалары зертханада ашылады, 5-күні 3D зертхана', () => {
  expect(camp.slice(0, 4).map((d) => labUrl(d, 'camp'))).toEqual([1, 2, 3, 4].map((n) => `/code/camp-${n}`))
  expect(labUrl(camp[4], 'home')).toBe('/circuit')
})
test('Сервердегі күй әлі жіберілмеген белгіні баспайды', () => {
  const r = { id: 'a', name: 'А', projects: [], days: [{ id: 1, is_open: true, home_open: true }, { id: 2, is_open: false, home_open: true }], marks: [{ day: 1, steps: [0], must: [], sent_at: null }, { day: 2, steps: [1], must: [0], sent_at: '2027-01-01T00:00:00Z' }] }
  const m = merge({ dirty: [1], steps: { 1: [0, 1], 2: [4] }, must: {}, sent: {} }, r)
  expect(m.steps).toEqual({ 1: [0, 1], 2: [1] }); expect(m.open).toEqual([1]); expect(m.ended).toEqual([1]); expect(Object.keys(m.sent)).toEqual(['2'])
})
test('Мұғалім қайта бастатқан күн: ескі белгілер қайтып келмейді, сабақ басынан ашылады', () => {
  const day = (id: number) => ({ id, is_open: true, home_open: true }), mark = (day: number, rev: number, round: number, steps: number[], redo: number[] = []) => ({ day, steps, must: [], sent_at: null, rev, round, redo })
  const was = { dirty: [1, 2], steps: { 1: [0, 1], 2: [0] }, must: { 1: [0] }, sent: { 1: 'x' }, rev: {}, round: {}, scene: { 1: { at: 7, ok: ['a'] }, 2: { at: 3, ok: ['b'] }, 3: { at: 2, ok: [] } } }
  const m = merge(was, { id: 'a', name: 'А', projects: [], days: [day(1), day(2), day(3)], marks: [mark(1, 1, 1, []), mark(2, 0, 0, []), mark(3, 1, 0, [0], [2])] })
  expect(m.steps).toEqual({ 1: [], 2: [0], 3: [0] }); expect(m.must[1]).toEqual([]); expect(m.sent[1]).toBeUndefined(); expect(m.dirty).toEqual([2])
  expect(Object.keys(m.scene)).toEqual(['2', '3']); expect(m.redo[3]).toEqual([2]); expect(m.rev[1]).toBe(1)
  expect(labUrl(camp[0], 'camp', 1)).toBe('/code/camp-1-r1')
})
test('Код кез келген жазылудан оқылады', () => { expect(cleanCode('#181 211-0090 ')).toBe('1812110090'); expect(cleanCode('http://localhost:5180/age#0448647224')).toBe('0448647224'); expect(showCode('1812110090')).toBe('181 211 0090') })

/* ── Сабақ сценарийі ── */
/** .sb3 блоктарын зертхана беретін түрге келтіреді (public/scratch-editor/main.js ішіндегі facts) */
function nodes(l: Blk[]): Node[][] {
  const { blocks } = toSb3(stacksOf(l)), b = blocks as Record<string, { opcode: string; next: string | null; topLevel: boolean; shadow: boolean; inputs: Record<string, [number, unknown]>; fields: Record<string, [string]> }>
  const node = (id: string): Node => {
    const x = b[id], n: Node = { op: x.opcode, a: Object.fromEntries(Object.entries(x.fields).map(([k, v]) => [k, v[0]])), c: {}, in: [] }
    for (const [k, [, v]] of Object.entries(x.inputs)) {
      if (Array.isArray(v)) { if (v[0] === 12) n.c[k] = { op: 'data_variable', a: {}, c: {}, in: [] }; else n.a[k] = v[1] as string } else if (k === 'SUBSTACK') n.in = list(v as string)
      else if (b[v as string].shadow) n.a[k] = Object.values(b[v as string].fields)[0][0]
      else n.c[k] = node(v as string)
    }
    return n
  }
  const list = (id: string | null): Node[] => (id ? [node(id), ...list(b[id].next)] : [])
  return Object.keys(b).filter((id) => b[id].topLevel).map(list)
}
const wires = { lamp: ['g', 's'], door: ['a', 'b', 'c', 'd', 'e'], auto: ['v', 't', 'e', 'g'] } as const
test.each(camp)('$id-күн сценарийі: әр қадамда теория, тапсырма, зертхана', (d) => {
  const s = scriptOf(d), t = s.reduce((a, x) => a + x.minutes, 0)
  expect(new Set(s.map((x) => x.id)).size).toBe(s.length); expect(t).toBeGreaterThanOrEqual(40); expect(t).toBeLessThanOrEqual(50)
  expect(s[0].kind).toBe('result'); expect(s[s.length - 1].kind).toBe('end'); expect(s.every((x) => x.say)).toBe(true)
  expect(s.flatMap((x) => (x.kind === 'make' ? [x.step] : []))).toEqual([0, 1, 2, 3, 4])
  s.slice(1, -1).forEach((x, i) => expect(x.kind === ['theory', 'task', 'make'][i % 3] || (i % 3 === 1 && ['pick', 'sort', 'order'].includes(x.kind)), x.id).toBe(true))
  for (const x of s) {
    if (x.kind === 'pick') expect(x.options.filter((o) => o.ok)).toHaveLength(1)
    // Бос жоба тексеруден өтпейді, суреттегі бағдарлама өтеді
    if (x.kind === 'make') {
      expect(x.checks.length).toBeGreaterThan(0)
      const c = x.lab && { lab: x.lab, wires: [], wired: false, power: false, cfg: start, done: false }
      const empty: Facts = { backdrop: 0, sprites: [{ x: 0, costumes: 2, stacks: [] }], circuit: c }, good: Facts = { backdrop: 1, sprites: [{ x: -150, costumes: 2, stacks: x.blocks ? nodes(x.blocks) : [] }], circuit: c && { ...c, wires: [...wires[x.lab as keyof typeof wires]], wired: true, power: true, done: true, cfg: { ...start, period: 2 } } }
      x.checks.forEach((k) => { expect(k.ok(empty), `${x.id}: ${k.text}`).toBe(false); expect(k.ok(good), `${x.id}: ${k.text}`).toBe(true) })
    }
  }
})
test('Әр қадамның тексеруі алдыңғы қадамның бағдарламасымен өтіп кетпейді', () => {
  for (const d of camp.slice(0, 4)) {
    const m = scriptOf(d).flatMap((x) => (x.kind === 'make' && x.blocks ? [x] : []))
    m.slice(1).forEach((x, i) => { const f: Facts = { backdrop: 0, sprites: [{ x: 0, costumes: 2, stacks: nodes(m[i].blocks!) }] }; expect(x.checks.every((c) => c.ok(f)), `${d.id} ${x.id}`).toBe(false) })
  }
})
test('Екі лабиринтте де мақсатқа жол бар, бастапқы орындар бос', () => {
  // Кейіпкердің өлшемі шамамен 48 × 56 қадам
  const free = (n: number, x: number, y: number) => Math.abs(x) <= 216 && Math.abs(y) <= 156 && mazes[n].every(([a, b, w, h]) => Math.abs(x - a) >= w / 2 + 24 || Math.abs(y - b) >= h / 2 + 28)
  const reach = (n: number, [gx, gy]: readonly number[]) => {
    const q = [[...START]], seen = new Set([`${START}`])
    for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; if (Math.hypot(x - gx, y - gy) < 24) return true; for (const [a, b] of [[5, 0], [-5, 0], [0, 5], [0, -5]]) { const k = `${x + a},${y + b}`; if (!seen.has(k) && free(n, x + a, y + b)) { seen.add(k); q.push([x + a, y + b]) } } }
    return false
  }
  expect(mazes.map((_, n) => free(n, ...START))).toEqual([true, true])
  expect([reach(0, KEY_AT), reach(0, DOOR), reach(1, DOOR)]).toEqual([true, true, true])
})
test('Zoom сілтемесі мен кіру коды бірге сақталады, басқа сілтеме өтпейді', () => {
  expect(zoomLink('Join: https://us05web.zoom.us/j/12345678901?pwd=aB.1 ', ' 9x#Q ')).toBe('https://us05web.zoom.us/j/12345678901?pwd=aB.1#9x%23Q')
  expect(zoomLink('https://zoom.us/j/12345678901', '1')).toBe('https://zoom.us/j/12345678901#1')
  for (const x of ['', 'https://meet.google.com/abc', 'https://zoom.us.evil.com/j/12345678901', 'https://evilzoom.us/j/12345678901', 'https://zoom.us/j/123']) expect(zoomLink(x, '1')).toBeNull()
  expect(zoomLink('https://zoom.us/j/12345678901', ' ')).toBeNull()
})
