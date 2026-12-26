import type { Block, Hero, RunResult, World } from './types'
import { countBlocks, find, flatten, hasType } from './blocks'
import { DX, DY, fullMask, startHero, step } from './world'
import { solve } from './solve'

export type MistakeKind =
  | 'empty' | 'crash-tree' | 'crash-rock' | 'crash-water' | 'crash-edge' | 'wrong-turn'
  | 'short' | 'overshoot' | 'missed-crystal' | 'too-many-blocks' | 'need-loop' | 'loop-count' | 'limit'

export interface Diagnosis {
  kind: MistakeKind
  /** Бірінші адастырған команда */
  blockId?: string
  /** Тақтада ерекшеленетін торкөздер */
  cells: { x: number; y: number }[]
  /** Мәреге/мақсатқа дейін қалған торкөз саны (түзу қалған жағдайда) */
  left?: number
  heroDir?: number
  text: string
  explain: string
  /** Жартылай шешімнің жолы */
  ghost: Hero[]
}

const dirName = ['жоғары', 'оңға', 'төмен', 'солға']

export function pathFrom(w: World, from: Hero): Hero[] {
  const cmds = solve(w, from) ?? []
  const out = [from]
  let h = from
  for (const c of cmds) { h = step(w, h, c)!; out.push(h) }
  return out
}

/** Оңтайлы қашықтықты азайтпаған бірінші команданы іздейді. */
export function firstMistake(w: World, r: RunResult): { blockId: string; before: Hero } | null {
  let before = startHero(w)
  let dist = solve(w, before)?.length ?? Infinity
  for (const f of r.frames) {
    if (f.event === 'loop') continue
    if (f.event === 'crash') return { blockId: f.blockId, before }
    const d = solve(w, f.hero)?.length ?? Infinity
    if (d >= dist) return { blockId: f.blockId, before }
    dist = d; before = f.hero
  }
  return null
}

export function diagnose(
  w: World, program: Block[], r: RunResult, opt: { maxBlocks?: number; needLoop?: boolean } = {},
): Diagnosis {
  const start = startHero(w)
  const full = pathFrom(w, start)
  const cut = full.slice(0, Math.max(2, Math.ceil(full.length / 2)))
  const uniq = (hs: { x: number; y: number }[]) =>
    hs.filter((h, i) => hs.findIndex((k) => k.x === h.x && k.y === h.y) === i).map(({ x, y }) => ({ x, y }))
  const mk = (d: Omit<Diagnosis, 'ghost' | 'cells'> & { cells?: Diagnosis['cells'] }): Diagnosis =>
    ({ cells: uniq(full.slice(1, 4)), ghost: cut, ...d })

  if (r.outcome === 'empty')
    return mk({ kind: 'empty', text: 'Бағдарлама әлі бос. Блокты басып, «Баста» блогының астына қос.', explain: 'Компьютер командасыз ештеңе істемейді. Алдымен бір «Алға жүр» блогын қосып көр.' })

  if (r.outcome === 'win') {
    if (opt.maxBlocks && countBlocks(program) > opt.maxBlocks)
      return mk({ kind: 'too-many-blocks', cells: [], text: `Мәреге жеттің! Енді бағдарламаны қысқарт: бұл деңгейде ${opt.maxBlocks} блоктан асырмау керек.`, explain: 'Қатарынан қайталанған блоктарды тауып, оларды бір «Қайтала» блогының ішіне сал.' })
    if (opt.needLoop && !hasType(program, 'repeat'))
      return mk({ kind: 'need-loop', cells: [], text: 'Жол дұрыс! Енді осыны «Қайтала» блогымен жасап көр.', explain: 'Бірдей командаларды бірнеше рет қойғанша, «Қайтала» блогына бір рет сал да, санын таңда.' })
  }
  if (r.outcome === 'limit')
    return mk({ kind: 'limit', text: 'Қадам тым көп болып кетті. Қайталау санын азайтып көр.', explain: 'Циклдың ішіне цикл салсаң, сандары көбейтіледі. Мысалы, 5 рет 5 қадам – 25 қадам.' })

  const bad = firstMistake(w, r)
  const last = r.frames[r.frames.length - 1]
  const badBlock = bad ? find(program, bad.blockId) : null
  const next = bad ? uniq(pathFrom(w, bad.before).slice(1, 4)).filter((c) => c.x !== bad.before.x || c.y !== bad.before.y) : []
  const inLoop = last.loops[last.loops.length - 1]

  // Бұрылыс қатесі соқтығыстан маңызды: себебі сол жерде.
  if (badBlock && badBlock.type !== 'forward')
    return mk({ kind: 'wrong-turn', blockId: bad!.blockId, cells: next, heroDir: bad!.before.dir,
      text: `Жебенің бағытына назар аудар. Кейіпкерің ${dirName[bad!.before.dir]} қарап тұрған кезде қай жаққа бұрылуы керек еді?`,
      explain: `Мына «${badBlock.type === 'left' ? 'Солға' : 'Оңға'} бұрыл» блогы жолдан адастырды. Өзіңді кейіпкердің орнына қойып, оның көзімен қара.` })

  if (r.outcome === 'crash' && last.crash) {
    const what = last.crash.what
    const kind = what === 'T' ? 'crash-tree' : what === 'O' ? 'crash-rock' : what === 'W' ? 'crash-water' : 'crash-edge'
    const name = { 'crash-tree': 'шыршаға соғылды', 'crash-rock': 'тасқа тірелді', 'crash-water': 'мұзды судың шетінде тоқтады', 'crash-edge': 'картаның шетіне жетті' }[kind]
    const loopish = inLoop && inLoop.round > 1
    return mk({ kind: loopish ? 'loop-count' : kind, blockId: loopish ? inLoop.id : last.blockId, cells: next.length ? next : [{ x: last.crash.x, y: last.crash.y }],
      text: loopish
        ? `Кейіпкерің ${inLoop.round}-қайталауда ${name}. Қайталау саны мен ішіндегі блоктарды тексер.`
        : `Кейіпкерің ${name}. Осы жерден алға жүруге бола ма, әлде бұрылу керек пе?`,
      explain: loopish
        ? 'Цикл ішіндегі командалар әр айналымда қайтадан орындалады. Бір айналымнан кейін кейіпкер қайда тұратынын саусағыңмен жүріп шық.'
        : 'Мына команда кейіпкерді кедергіге апарды. Оның алдына бұрылыс қой немесе артық «Алға жүр» блогын алып таста.' })
  }

  const atFinish = w.finish && r.final.x === w.finish.x && r.final.y === w.finish.y
  if (atFinish && r.final.mask !== fullMask(w)) {
    const miss = w.crystals.filter((_, i) => !(r.final.mask & (1 << i)))
    return mk({ kind: 'missed-crystal', cells: miss, blockId: bad?.blockId,
      text: `Мәреге жеттің, бірақ ${miss.length} кристалл жолда қалды. Алдымен соған бар.`,
      explain: 'Кристалды алу үшін кейіпкер оның торкөзіне басуы керек. Кристалл арқылы өтетін жолды сызып көр.' })
  }
  if (bad)
    return mk({ kind: 'overshoot', blockId: bad.blockId, cells: next.length ? next : w.finish ? [w.finish] : [],
      text: 'Осы жерден кейін кейіпкер керек жолдан шығып кетті. Артық «Алға жүр» жоқ па?',
      explain: 'Мына блоктан кейін мақсат жақындаудың орнына алыстады. Осы блокты алып таста немесе алдына бұрылыс қой.' })

  // Барлық команда дұрыс, бірақ жетпей қалды
  const rest = pathFrom(w, r.final)
  let left = 0
  const f = r.final
  while (rest[left + 1] && rest[left + 1].dir === f.dir && (rest[left + 1].x !== rest[left].x || rest[left + 1].y !== rest[left].y)) left++
  const loops = flatten(program).filter((b) => b.type === 'repeat')
  const ahead = { x: f.x + DX[f.dir], y: f.y + DY[f.dir] }
  if (loops.length && loops.length === program.length)
    return mk({ kind: 'loop-count', blockId: loops[0].id, cells: uniq(rest.slice(1, 4)), left,
      text: 'Цикл дұрыс жұмыс істеп тұр, бірақ кейіпкер мәреге жетпеді. Тағы неше рет қайталау керек?',
      explain: 'Қайталау санын өзгерт: «+» батырмасын басып, қайта іске қос.' })
  return mk({ kind: 'short', cells: uniq(rest.slice(1, 4)), left, heroDir: f.dir,
    text: left > 0
      ? 'Кейіпкерің мақсатқа жетпей қалды. Тағы қанша торкөз жүру керек екенін санап көрші.'
      : `Әзірге бәрі дұрыс! Енді кейіпкер ${dirName[f.dir]} қарап тұр. Келесі торкөзге жету үшін қай жаққа бұрылады?`,
    explain: left > 0
      ? `Алда түзу жолмен ${left} торкөз бар. Соңына сонша «Алға жүр» қос.`
      : `Алдындағы торкөз (${ahead.x + 1}-баған, ${ahead.y + 1}-қатар) керек жол емес. Бұрылыс блогын қосып, жебені қара.` })
}
