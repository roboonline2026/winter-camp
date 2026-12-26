import { describe, expect, it } from 'vitest'
import { CORE, labs } from '@/content/day5/labs'
import { courses, parentMessage, teasers } from '@/content/offer'
import { unoPins } from '@/engine/circuit/pins'
import { code, heroAt, judge, output, start, status, type Seen } from '@/engine/circuit/sim'
import type { Cfg, Env, LabId } from '@/engine/circuit/types'
import { needs } from '@/engine/circuit/scene'
import { certificate } from '@/pages/Finale'

const env = (e: Partial<Env>): Env => ({ t: 0, press: null, count: 0, x: 90, wait: 3, ...e })
const ids = new Set(unoPins.map((p) => p.id))
describe('3D зертхана', () => {
  it('әр сымның орны бар, бір аяққа екі сым түспейді', () => {
    for (const l of labs) {
      const used = new Set<string>()
      for (const w of [...l.ready, ...l.wires]) { const free = w.to.find((p) => !used.has(p)); expect(free, `${l.id}/${w.id}`).toBeTruthy(); used.add(free!); for (const p of w.to) expect(ids.has(p) || /^rail\.[1-4]$/.test(p), p).toBe(true); expect(l.parts).toContain(w.from.split('.')[0]) }
      expect(new Set([...l.ready, ...l.wires].map((w) => w.from)).size).toBe(l.ready.length + l.wires.length)
    }
  })
  it('кодтағы аяқтар мен сымдағы аяқтар бірдей', () => {
    for (const l of labs) { const c = code(l.id, start); for (const w of [...l.ready, ...l.wires]) if (/^\d+$/.test(w.to[0])) expect(new RegExp(`\\b${w.to[0]}\\b`).test(c), `${l.id}: ${w.to[0]}`).toBe(true) }
  })
  it('15 жоба бар, басқару аяқтары мен атаулары қайталанбайды', () => {
    expect(labs).toHaveLength(15); expect(CORE).toBe(3); expect(new Set(labs.map((l) => l.id)).size).toBe(15); expect(new Set(labs.map((l) => l.title)).size).toBe(15)
    for (const l of labs) {
      const data = [...l.ready, ...l.wires].map((w) => w.to[0]).filter((p) => /^(\d+|A\d)$/.test(p)); expect(new Set(data).size, l.id).toBe(data.length)
      expect([...l.ready, ...l.wires].filter((w) => w.to[0] === 'GND.1').length, l.id).toBeLessThanOrEqual(3)
      for (const w of l.wires) { expect(w.name, l.id).toBeTruthy(); expect(w.why, l.id).toBeTruthy() }
      for (const k of l.knobs) { expect(start[k.key], `${l.id}: ${k.key}`).toBeGreaterThanOrEqual(k.min); expect(start[k.key]).toBeLessThanOrEqual(k.max) }
    }
  })
  it('бағдаршамда бір уақытта бір ғана шам жанады, реті дұрыс', () => {
    const c = { ...start, red: 4, yellow: 1, green: 3 }, at = (t: number) => output('traffic', c, env({ t }))
    for (let t = 0; t < 20; t += 0.1) { const o = at(t); expect([o.r, o.y, o.g].filter(Boolean)).toHaveLength(1) }
    expect([0, 4.5, 6, 8.5, 9.5].map((t) => { const o = at(t); return o.r ? 'r' : o.y ? 'y' : 'g' }).join('')).toBe('rygyr')
  })
  it('есік батырмадан ашылып, үш секундтан кейін жабылады; датчик шекке қарайды', () => {
    const c = { ...start, angle: 90, limit: 40 }
    expect([1, 2.5, 5.5].map((t) => output('door', c, env({ t, press: 2 })).angle)).toEqual([0, 90, 0])
    expect([90, 40, 30].map((x) => output('auto', c, env({ x })).angle)).toEqual([0, 0, 90])
  })
  it('әр жоба дұрыс баптаумен орындалады, бастапқысымен орындалмай, кеңес береді', () => {
    const fix: Partial<Record<LabId, Partial<Cfg>>> = { traffic: { red: 4, green: 4 }, door: { angle: 90 }, auto: { limit: 40 }, bell: { tone: 800 }, street: { dark: 40 }, rgb: { cr: 204, cb: 204 }, melody: { n2: 3, n3: 5, n4: 8 }, alarm: { hold: 4 }, counter: { add: 1 }, parking: { stop: 60 }, thermo: { hot: 30 }, crossing: { walk: 5 } }
    const play = (id: LabId, c: Cfg) => {
      const l = labs.find((x) => x.id === id)!, seen: Seen = new Set(), said: (string | true)[] = []
      const xs = l.input ? [l.input.max, l.input.min] : [0]
      for (const x of xs) for (let t = 0; t < 14; t += 0.1) { const press = l.press && t >= 4 ? 4 : null, r = judge(id, c, env({ t, x, press, count: press === null ? 0 : Math.min(5, Math.floor((t - 4) / 0.5) + 1), wait: 3 }), seen); if (r === true) return true; if (r) said.push(r) }
      return said[0] ?? null
    }
    for (const l of labs) { expect(play(l.id, { ...start, ...fix[l.id] }), l.id).toBe(true); if (fix[l.id] && l.id !== 'rgb') expect(play(l.id, start), l.id).toBeTypeOf('string') }
    expect(play('rgb', start)).toBeNull(); expect(play('rgb', { ...start, cr: 51 })).toBeTypeOf('string')
    expect(judge('reaction', start, env({ t: 2, press: 1, wait: 3 }), new Set())).toMatch(/Ерте/)
    expect(judge('counter', { ...start, add: 1 }, env({ count: 4, press: 1, t: 2 }), new Set())).toBeNull()
  })
  it('күй жазуы мен кейіпкер орны әр жобада есептеледі', () => {
    for (const l of labs) for (const t of [0, 1, 5]) { const e = env({ t, press: 0.5, count: 1, x: l.input?.start ?? 0 }); expect(status(l.id, start, e), l.id).toBeTruthy(); expect(heroAt(l.id, start, e).every(Number.isFinite)).toBe(true) }
    const c = { ...start, walk: 5 }; expect(heroAt('crossing', c, env({ t: 9, press: 1 }))[1]).toBeCloseTo(-13.2); expect(heroAt('crossing', start, env({ t: 9, press: 1 }))[1]).toBeGreaterThan(-11)
  })
})
describe('қорытынды мен жарнама', () => {
  it('куәлікке тек аяқталған күндер жазылады, аты код болып енбейді', () => {
    const s = certificate({ name: '<b>&"', done: [1, 5], levels: 12 }); expect(s).not.toContain('<b>'); expect(s).toContain('5-күн'); expect(s).not.toContain('2-күн')
  })
  it('курс туралы мәтінде үй тақырыбы жоқ, сабақ нөмірі курсқа сыяды', () => {
    expect(JSON.stringify([courses, teasers, labs])).not.toMatch(/үйшік/i)
    for (const t of teasers) expect(t.lesson).toBeLessThanOrEqual(courses.find((c) => c.id === t.course)!.lessons)
    expect(parentMessage({ course: 'PRO', picks: ['card'] })).toContain('картамен')
  })
})
describe('дайын модельдер', () => {
  it('керек файлдың бәрі орнында әрі авторы көрсетілген', () => {
    const files = Object.keys(import.meta.glob('../public/models/*.{glb,webp}', { query: '?url' })).map((f) => f.split('/').pop()!)
    const credits = Object.values(import.meta.glob('../public/models/CREDITS.md', { query: '?raw', import: 'default', eager: true }))[0] as string
    expect(files.length).toBeGreaterThan(9)
    for (const f of files) expect(credits, f).toContain(f)
    for (const id of new Set(labs.flatMap((l) => needs(l.id, l.parts)))) expect(files).toContain(`${id}.glb`)
  })
})
