import { describe, expect, it } from 'vitest'
import { at, B, C, end, game, hero, On, R, sprite, U, walk } from '@/content/build'
import { checkMissions, factsOf, hatsFor, missions, paletteFor, starter } from '@/content/missions'
import { quizzes } from '@/content/quiz'
import { live, plans, after, dayOf, lessons, days } from '@/content/days'
import { currentDay, nextDay, overall, skills } from '@/content/progress'
import { useApp, withBadges } from '@/app/store'
import { allBlocks, cloneScript, findBlock, moveBlock, partial } from '@/engine/game/blocks'
import { dimsFor } from '@/engine/game/looks'
import { gameHtml } from '@/engine/game/export'
import { simulate } from '@/engine/game/runtime'
import type { GameDoc, Script } from '@/engine/game/types'

const none = { hero: null }, dims = dimsFor(none), walkers = { hero: { urls: ['', ''] as [string, string], w: 200, h: 300, walk: true, name: 'Ақбөкен' } }

describe('ойын қозғалтқышы', () => {
  it('жанасу бір рет қана іске қосылады, тиіп тұрғанда қайталанбайды', () => {
    const t = simulate(game('field', [hero(-60, 0, [On.key(R, B.x(6))]), sprite('gem', 'К', 'crystal', 60, 0, [On.touch('hero', B.add('score', 1))])]), dims, { until: 3, keys: [[0, 0.9, R]] })
    expect(end(t).vars.score).toBe(1)
  })
  it('сахнадан шықпайды, кері бұрылады', () => {
    const t = simulate(game('field', [sprite('a', 'А', 'ball', 0, 0, [On.start(B.forever(B.step(9), B.bounce()))])]), dims, { until: 12 })
    expect(t.every((s) => Math.abs(s.s.a.x) <= 240)).toBe(true); expect(t.some((s) => s.s.a.dir === 'left')).toBe(true); expect(end(t).status).toBe('play')
  })
  it('соңғы деңгейдегі «келесі» жеңіске жеткізеді, кейіпкер бастау орнына оралады', () => {
    const t = simulate(game(['field', 'cave'], [hero(-100, 0, [On.start(B.wait(1), B.goto(100, 0), B.next(), B.wait(1), B.next())])]), dims, { until: 4 })
    expect(at(t, 1.5)).toMatchObject({ level: 2, s: { hero: { x: -100 } } }); expect(end(t).status).toBe('win')
  })
  it('бос цикл мен өшірілген спрайтқа сілтеме ойынды қатырмайды', () => {
    expect(end(simulate(game('field', [hero(0, 0, [On.start(B.forever()), On.start(B.repeat(500, B.repeat(500))), On.touch('жоқ', B.win()), On.start(B.chase('жоқ', 3), B.if(C.touch('жоқ'), B.lose()))])]), dims, { until: 2 })).status).toBe('play')
  })
  it('блокты өз ішіне салуға болмайды, көшірменің id-лері бөлек', () => {
    const inner = B.repeat(2, B.x(1)), outer = B.forever(inner), ss = [On.start(outer)]
    expect(moveBlock(ss, outer.id, { list: `b:${inner.id}`, index: 0 })).toBe(ss)
    const c = cloneScript(ss[0]); expect(allBlocks([c]).some((b) => findBlock(ss, b.id))).toBe(false); expect(allBlocks(partial(ss, 2))).toHaveLength(1)
  })
})
describe('ойын шеберханасының тапсырмалары', () => {
  const add = (d: GameDoc, id: string, ss: Script[]): GameDoc => ({ ...d, sprites: d.sprites.map((s) => (s.id === id ? { ...s, scripts: [...s.scripts, ...ss] } : s)) })
  const ex = (day: number, id: string) => missions[day].find((m) => m.id === id)!.example!.scripts()
  const run = (day: number, d: GameDoc, flags: string[] = []) => missions[day].filter((_, i) => !checkMissions(day, factsOf(d, walkers, flags))[i]).map((m) => m.id)
  let d2 = add({ ...starter(2), bgs: [{ nodes: [{ id: 'a' } as never] }] }, 'hero', [...ex(2, 'start'), ...ex(2, 'keys').slice(1), ...ex(2, 'anim'), ...ex(2, 'hello')])
  d2 = { ...d2, sprites: [...d2.sprites, sprite('cloud', 'Б', 'cloud', 0, 100, ex(2, 'alive'))] }
  let d3 = add(starter(3), 'hero', [...ex(3, 'reset'), ...ex(3, 'lose'), ...ex(3, 'win')])
  d3 = { ...d3, sprites: [...d3.sprites, sprite('gem', 'К', 'crystal', 80, 0, ex(3, 'gem')), sprite('cloud', 'Б', 'cloud', 0, 100, ex(3, 'enemy'))] }
  const d4 = { ...add(d3, 'hero', [...ex(4, 'levels'), ...ex(4, 'timer')]), title: 'Кристалл', intro: 'Жебемен жүр, кристалл жина!', menu: true, bgs: [{ preset: 'field' }, { preset: 'cave' }] }
  it('бастапқы ойында тапсырмалар дайын емес', () => { expect(run(2, starter(2))).toHaveLength(6); expect(run(3, starter(3))).toHaveLength(6); expect(run(4, starter(4)).length).toBeGreaterThan(5) })
  it('мысалдағы блоктар тапсырманы орындайды', () => { expect(run(2, d2)).toEqual([]); expect(run(3, d3)).toEqual([]); expect(run(4, d4, ['won', 'shown'])).toEqual([]) })
  it('мысалдар сол күннің палитрасына сыяды', () => { for (const day of [2, 3, 4]) for (const m of missions[day]) if (m.example) { const s = m.example.scripts(); expect(s.every((x) => hatsFor(day).includes(x.hat)), m.id).toBe(true); expect(allBlocks(s).every((b) => paletteFor(day).includes(b.t)), m.id).toBe(true) } })
  it('жаңылыс пернелер мен қозғалмайтын кедергі қабылданбайды', () => {
    const bad = { ...d2, sprites: d2.sprites.map((s) => (s.id === 'hero' ? { ...s, scripts: [On.key(R, B.x(-8)), ...walk().slice(1)] } : s)) }; expect(run(2, bad)).toContain('keys')
    const still = { ...d3, sprites: d3.sprites.map((s) => (s.id === 'cloud' ? { ...s, scripts: s.scripts.slice(1) } : s)) }; expect(run(3, still)).toEqual(['enemy'])
  })
  it('4-күннің бастапқы ойынын жеңуге болады', () => {
    const t = simulate(starter(4), dims, { until: 90, seed: 3, pilot: (g) => { const h = g.actors.hero, k = g.actors.gem; return [Math.abs(k.x - h.x) > 8 ? (k.x > h.x ? R : 'ArrowLeft') : '', Math.abs(k.y - h.y) > 8 ? (k.y > h.y ? U : 'ArrowDown') : ''].filter(Boolean) } })
    expect(['win', 'lose']).toContain(end(t).status); expect(Math.max(...t.map((s) => s.vars.score))).toBeGreaterThan(2)
  })
  it('жүктелетін HTML-ге баланың мәтіні код болып енбейді', () => {
    const h = gameHtml('var a="</script>"', { ...d2, title: '</title><script>alert(1)</script>' }, none)
    expect(h.match(/<script/g)).toHaveLength(2); expect(h.match(/<\/script>/g)).toHaveLength(2)
    expect(JSON.parse(h.split('type="application/json">')[1].split('</script>')[0]).doc.title).toContain('alert(1)')
  })
})
describe('2–5 күн құрылымы', () => {
  it('тест: әр күнде кемінде 10 сұрақ, жауаптары бар', () => {
    for (const [d, qs] of Object.entries(quizzes)) {
      expect(qs.length).toBeGreaterThanOrEqual(10); expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length); if (+d > 1) expect(new Set(qs.map((q) => q.kind)).size).toBeGreaterThanOrEqual(4)
      for (const q of qs) { if (q.kind === 'line') expect(findBlock(q.script, q.bug), q.id).toBeTruthy(); if (q.kind === 'choice') expect(q.options[q.correct], q.id).toBeTruthy(); if (q.kind === 'count') expect(q.answer).toBeLessThanOrEqual(q.max) }
    }
  })
  it('код сұрақтарының жауабын қозғалтқыш растайды', () => {
    const play = (d: number, id: string, until: number) => { const q = quizzes[d].find((x) => x.id === id)!; if (q.kind !== 'choice') throw Error(); return { s: end(simulate(game('field', [hero(0, 0, q.script)]), dims, { until })), a: q.options[q.correct] } }
    const a = play(2, '2-6', 1); expect(a.a).toBe(`x: ${a.s.s.hero.x}`)
    const b = play(3, '3-2', 1); expect(b.a).toBe(`${b.s.vars.score}`)
    const c = play(4, '4-4', 3.4); expect(c.a).toBe(`${c.s.vars.time}`)
  })
  it('жоспар үзіліссіз 120 минут, әр сілтеме өз күнін табады', () => {
    for (const [d, p] of Object.entries(plans)) {
      let m = 600; for (const a of p) { expect(a.time, a.id).toBe(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`); m += a.minutes; expect(dayOf(a.to), a.id).toBe(+d); if (a.to.startsWith('/learn/')) expect(a.to.slice(7) in lessons).toBe(true) }
      expect(m, `${d}-күн`).toBe(+d === 5 ? 660 : 720); expect(live[+d].agenda.length).toBeGreaterThan(2)
    }
    expect(after('break3')).toBe('/learn/ifs'); expect(new Set(Object.values(plans).flat().map((a) => a.id)).size).toBe(Object.values(plans).flat().length); expect(days.every((d) => d.ready)).toBe(true)
  })
  it('сабақ соңындағы сілтеме жоспардағы келесі тапсырмаға апарады', async () => { for (const p of Object.values(plans)) for (const [i, a] of p.entries()) if (a.to.startsWith('/learn/')) { const l = await lessons[a.to.slice(7) as 'games'](); expect(l.next.to, a.id).toBe(p[i + 1].to); expect(l.day ?? 1).toBe(dayOf(a.to)) } })
  it('барыс күн бойынша бөлек есептеледі', () => {
    const s = structuredClone({ ...useApp.getInitialState(), ...Object.fromEntries(Object.entries(useApp.getInitialState()).filter(([, v]) => typeof v === 'function').map(([k]) => [k, null])) }) as never as ReturnType<typeof useApp.getState>
    expect(overall(s, 2)).toBe(0); expect(currentDay(s)).toBe(1); expect(nextDay(s)).toBe(2)
    const x = { ...s, lastRoute: '/maker/my?day=4', activities: Object.fromEntries(plans[4].map((a) => [a.id, { step: 0, doneSteps: [], done: true, mistakes: 0 }])) }
    expect(currentDay(x)).toBe(4); expect(overall(x, 4)).toBe(1); expect(overall(x, 3)).toBe(0); expect(nextDay(x)).toBe(5)
    expect(Object.keys(withBadges(x).badges)).toContain('gamedev'); expect(new Set(skills.map((k) => k.id)).size).toBe(skills.length)
  })
})
