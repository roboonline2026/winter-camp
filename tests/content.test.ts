import { describe, expect, it } from 'vitest'
import { narration } from '@/engine/narration'
import d1 from '@/content/narration/day-1.json'
import d2 from '@/content/narration/day-2.json'
import d3 from '@/content/narration/day-3.json'
import d4 from '@/content/narration/day-4.json'
import d5 from '@/content/narration/day-5.json'
import { uno } from '@/content/day5/uno'
import { bgs } from '@/content/day2/bgs'
import { coords } from '@/content/day2/coords'
import { keys } from '@/content/day2/keys'
import { anim } from '@/content/day2/anim'
import { rules } from '@/content/day3/rules'
import { vars } from '@/content/day3/vars'
import { chance } from '@/content/day3/chance'
import { ifs } from '@/content/day3/ifs'
import { design } from '@/content/day4/design'
import { stages } from '@/content/day4/stages'
import { sounds } from '@/content/day4/sounds'
import { testing } from '@/content/day4/testing'
import { dimsFor } from '@/engine/game/looks'
import { allBlocks } from '@/engine/game/blocks'
import { runChecks, withScripts } from '@/engine/lesson/gameActivities'
import type { Script } from '@/engine/game/types'
import { games } from '@/content/day1/games'
import { graphics } from '@/content/day1/graphics'
import { tools } from '@/content/day1/tools'
import { algorithms } from '@/content/day1/algorithms'
import { levels } from '@/content/levels'
import { quiz } from '@/content/quiz'
import { checkAll } from '@/engine/drawing/rules'
import { demoAt, demoLength } from '@/engine/drawing/demo'
import { hits } from '@/engine/drawing/nodes'
import { contrast } from '@/engine/drawing/color'
import { buildWorld } from '@/engine/program/world'
import { run } from '@/engine/program/run'
import { countBlocks, parse } from '@/engine/program/blocks'
import { cuesFor, split } from '@/engine/narration/split'

const texts = narration
const all = [games, graphics, tools, algorithms, bgs, coords, keys, anim, rules, vars, chance, ifs, design, stages, sounds, testing, uno]
// Оқушының кейіпкері әртүрлі болады: әдепкі, жіңішке биік және жалпақ
const shapes = [null, [200, 420], [420, 220]].map((d) => dimsFor({ hero: d && { urls: ['', ''], w: d[0]!, h: d[1]!, walk: false, name: '' } }))
const bare = (v: unknown) => JSON.stringify(v, (k, x) => (k === 'id' ? undefined : x))
const usable = (ss: Script[], a: { palette: string[]; hats: string[] }, seed: Script[]) => { const fresh = ss.filter((s) => !seed.some((x) => bare(x) === bare(s))); return fresh.every((s) => a.hats.includes(s.hat)) && allBlocks(fresh).every((b) => a.palette.includes(b.t)) }

describe('сабақ мазмұны', () => {
  for (const l of all) for (const s of l.steps) it(`${l.id}/${s.id}`, () => {
    expect(texts[s.narration], 'диктор мәтіні').toBeTruthy()
    if (s.requiredAction.kind !== 'watch') { expect(s.hints.length).toBeGreaterThan(0); expect(s.errorMessage).toBeTruthy() }
    const a = s.requiredAction
    if (a.kind === 'choice') expect(a.options.some((o) => o.id === a.correct)).toBe(true)
    if (a.kind === 'classify') for (const i of a.items) expect(a.bins.map((b) => b.id)).toContain(i.bin)
    if (a.kind === 'contrast') {
      const ok = a.colors.filter((c) => a.backgrounds.every((b) => contrast(c, b.color) >= a.min))
      expect(ok.length).toBeGreaterThan(0); expect(ok.length).toBeLessThan(a.colors.length)
    }
    if (a.kind === 'choice' && a.board) for (const o of a.options) expect(run(buildWorld(a.board), parse(o.commands!)).outcome === 'win').toBe(o.id === a.correct)
    if (a.kind === 'order') for (const r of a.rules) expect(a.cards.findIndex((c) => c.id === r.before)).toBeLessThan(a.cards.findIndex((c) => c.id === r.after))
    if (a.kind === 'bug') expect(a.lines.some((x) => x.id === a.bug)).toBe(true)
    if (s.demonstration && typeof s.demonstration === 'object') { const n = split(texts[s.narration]).length; expect(s.demonstration.segs.length, 'көрініс пен сөйлем саны').toBe(n) }
    if (a.kind === 'game') {
      const seed = a.doc.sprites.find((x) => x.id === a.edit)!.scripts
      expect(usable(a.solution, a, seed), 'шешім палитрадағы блоктан құралады').toBe(true)
      expect(runChecks(a.doc, a.checks, shapes[0]), 'бастапқы күйі дайын болмауы керек').toContain(false)
      for (const d of shapes) expect(runChecks(withScripts(a.doc, a.edit, a.solution), a.checks, d)).toEqual(a.checks.map(() => true))
      if (a.demo) expect(a.solution.slice(0, seed.length).map((x) => x.hat), 'көрсетілім дайын бағдарламадан кейін жалғасады').toEqual(seed.map((x) => x.hat))
    }
    if (a.kind === 'draw') {
      expect(checkAll(s.validationRules!, a.seed, a.seed, []).ok, 'бастапқы күйі дайын болмауы керек').toBe(false)
      if (s.animationTimeline) {
        const end = demoAt(s.animationTimeline, a.seed, demoLength(s.animationTimeline) + 1)
        expect(end.done).toBe(true)
        // «undo» мен «топтау» нақты батырманы талап етеді, қалғанын көрсетілім дәл орындауы тиіс
        if (!['undo', 'group', 'erase'].includes(s.id)) expect(checkAll(s.validationRules!, end.nodes, a.seed, [{ a: 'fill' }]), 'көрсетілім тапсырманы орындайды').toEqual({ ok: true })
      }
    }
  })
  it('бояу көрсетілімі дәл пішінді басады', () => {
    for (const s of tools.steps) for (const d of s.animationTimeline ?? []) if (d.a === 'tap' && d.patch && s.requiredAction.kind === 'draw')
      for (const id of Object.keys(d.patch)) expect(hits(s.requiredAction.seed.find((n) => n.id === id)!, d.at)).toBe(true)
  })
  it('40 деңгейдің де диктор мәтіні бар және қайталанбайды', () => {
    const t = levels.map((l) => texts[`l-${l.id}`])
    expect(t.every(Boolean)).toBe(true); expect(new Set(t).size).toBe(40)
  })
  it('күндердің диктор кілттері қайталанбайды және бәрі қолданылады', () => {
    const ks = [d1, d2, d3, d4].flatMap((d) => Object.keys(d)); expect(new Set(ks).size).toBe(ks.length)
    for (const d of [d2, d3, d4, d5]) for (const k of Object.keys(d)) expect(all.some((l) => l.steps.some((s) => s.narration === k)), k).toBe(true)
  })
  it('субтитрлер сөйлемге дұрыс бөлінеді', () => {
    expect(split('Сәлем! Қалайсың? Жақсы.')).toEqual(['Сәлем!', 'Қалайсың?', 'Жақсы.'])
    for (const [k, v] of Object.entries(texts)) { const s = split(v); expect(s.join(' '), k).toBe(v); expect(cuesFor(s, 10).total).toBeCloseTo(10) }
  })
})
describe('тест сұрақтары', () => {
  it('кемінде 10 сұрақ, 6 түрлі формат', () => { expect(quiz.length).toBeGreaterThanOrEqual(10); expect(new Set(quiz.map((q) => q.kind)).size).toBe(6) })
  it('болжау, қате және санау сұрақтарының жауабы дәл', () => {
    for (const q of quiz) {
      if (q.kind === 'predict') { const f = run(buildWorld(q), parse(q.program)).final; expect(q.options[q.correct]).toMatchObject({ x: f.x, y: f.y }) }
      if (q.kind === 'bug') { const w = buildWorld(q); expect(run(w, parse(q.program)).outcome).not.toBe('win'); const p = parse(q.program); p[q.bug] = { id: 'z', type: 'right' }; expect(run(w, p).outcome).toBe('win') }
    }
    expect(countBlocks(parse('8(F)'))).toBe(2)
  })
})
