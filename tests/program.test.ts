import { describe, expect, it } from 'vitest'
import { buildWorld } from '@/engine/program/world'
import { run } from '@/engine/program/run'
import { checkMap } from '@/engine/program/solve'
import { diagnose } from '@/engine/program/diagnose'
import { countBlocks, find, insert, locate, makeBlock, move, parse, remove, setTimes } from '@/engine/program/blocks'

const w = buildWorld({ map: ['S..F', '.T..'], dir: 1 })
const d = (src: string, map = w, o = {}) => { const p = parse(src); return { p, r: run(map, p), x: diagnose(map, p, run(map, p), o) } }

describe('интерпретатор', () => {
  it('циклды дұрыс орындайды', () => {
    const r = run(w, parse('3(F)'))
    expect(r.outcome).toBe('win')
    expect(r.frames.filter((f) => f.event === 'loop').map((f) => f.loops[0].round)).toEqual([1, 2, 3])
  })
  it('бірнеше дұрыс шешімді қабылдайды', () => {
    for (const s of ['F3', '3(F)', '2(F) F', 'F 2(F)', 'L R F3']) expect(run(w, parse(s)).outcome).toBe('win')
  })
  it('соқтығысқанда тоқтайды', () => {
    const r = run(w, parse('F R F F F'))
    expect(r.outcome).toBe('crash')
    expect(r.frames).toHaveLength(3)
    expect(r.frames[2].crash).toEqual({ x: 1, y: 1, what: 'T' })
  })
  it('шексіз ұзамайды', () => {
    const r = run(w, parse('12(12(12(L)))'), 600)
    expect(r.outcome).toBe('limit')
    expect(r.frames.length).toBeLessThanOrEqual(601)
  })
  it('бос цикл мен бос бағдарлама', () => {
    expect(run(w, []).outcome).toBe('empty')
    expect(run(w, [makeBlock('repeat')]).outcome).toBe('incomplete')
  })
})

describe('блоктарды өңдеу', () => {
  it('ортасына қосу, цикл ішіне салу, көшіру, өшіру', () => {
    let p = parse('F R 2(L)')
    const rep = p[2]
    p = insert(p, { parent: null, index: 1 }, makeBlock('left'))
    expect(p.map((b) => b.type)).toEqual(['forward', 'left', 'right', 'repeat'])
    p = move(p, p[0].id, { parent: rep.id, index: 1 })
    expect(p.map((b) => b.type)).toEqual(['left', 'right', 'repeat'])
    expect(countBlocks(p)).toBe(5)
    p = move(p, p[0].id, { parent: null, index: 2 })
    expect(p.map((b) => b.type)).toEqual(['right', 'left', 'repeat'])
    expect(remove(p, rep.id)).toHaveLength(2)
  })
  it('цикл өз ішіне түспейді', () => {
    const p = parse('2(3(F))')
    const inner = (p[0] as { body: { id: string }[] }).body[0]
    expect(move(p, p[0].id, { parent: inner.id, index: 0 })).toBe(p)
  })
  it('қайталау саны 1–12 аралығында', () => {
    const p = parse('2(F)')
    expect(find(setTimes(p, p[0].id, 99), p[0].id)).toMatchObject({ times: 12 })
    expect(find(setTimes(p, p[0].id, 0), p[0].id)).toMatchObject({ times: 1 })
    expect(locate(p, p[0].id)).toEqual({ parent: null, index: 0 })
  })
})

describe('кеңес', () => {
  it('бағдарламаға қарай әртүрлі себеп табады', () => {
    expect(d('').x.kind).toBe('empty')
    expect(d('F2').x).toMatchObject({ kind: 'short', left: 1 })
    expect(d('F R F').x.kind).toBe('wrong-turn')
    expect(d('2(F)').x.kind).toBe('loop-count')
    const over = buildWorld({ map: ['S.F.'], dir: 1 })
    expect(d('F3', over).x.kind).toBe('overshoot')
    const cr = buildWorld({ map: ['S.F', '*..'], dir: 1 })
    expect(d('F2', cr).x.kind).toMatch(/missed-crystal/)
    expect(d('F4').x.kind).toBe('crash-edge')
    expect(d('F3', w, { maxBlocks: 2 }).x.kind).toBe('too-many-blocks')
  })
  it('толық шешімді бермейді', () => {
    const { x } = d('F R F')
    expect(x.ghost.length).toBeLessThan(4)
  })
})

describe('карта тексеру', () => {
  const c = (map: string[]) => checkMap(buildWorld({ map, dir: 1 })).problem
  it('неге өтілмейтінін айтады', () => {
    expect(c(['..F'])).toBe('no-start')
    expect(c(['S..'])).toBe('no-finish')
    expect(c(['STF'])).toBe('finish-unreachable')
    expect(c(['S.FT*'])).toBe('crystal-unreachable')
    expect(c(['S*F'])).toBeNull()
  })
})
