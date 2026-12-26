import type { Block, Frame, RunResult, World } from './types'
import { cellAt, DX, DY, isGoal, startHero, step } from './world'

const popcount = (n: number) => { let c = 0; while (n) { c += n & 1; n >>= 1 } return c }

/** Бағдарламаны түгел есептейді. Интерфейс дайын кадрларды ойнатады, сондықтан шексіз цикл мүмкін емес. */
export function run(world: World, program: Block[], maxSteps = 600): RunResult {
  const frames: Frame[] = []
  let hero = startHero(world)
  let stop: 'crash' | 'limit' | null = null
  const loops: Frame['loops'] = []

  const exec = (list: Block[]) => {
    for (const b of list) {
      if (stop) return
      if (frames.length >= maxSteps) { stop = 'limit'; return }
      if (b.type === 'repeat') {
        const loop = { id: b.id, round: 0, times: b.times }
        loops.push(loop)
        for (let i = 0; i < b.times && !stop; i++) {
          loop.round = i + 1
          if (frames.length >= maxSteps) { stop = 'limit'; break }
          frames.push({ hero, event: 'loop', blockId: b.id, loops: loops.map((l) => ({ ...l })) })
          exec(b.body)
        }
        loops.pop()
        continue
      }
      const next = step(world, hero, b.type)
      const base = { blockId: b.id, loops: loops.map((l) => ({ ...l })) }
      if (!next) {
        const x = hero.x + DX[hero.dir], y = hero.y + DY[hero.dir]
        frames.push({ ...base, hero, event: 'crash', crash: { x, y, what: cellAt(world, x, y) ?? 'edge' } })
        stop = 'crash'
        return
      }
      const event = b.type !== 'forward' ? 'turn' : next.mask !== hero.mask ? 'crystal' : 'move'
      hero = next
      frames.push({ ...base, hero, event })
    }
  }
  exec(program)
  const outcome = !program.length || !frames.length ? 'empty' : stop ?? (isGoal(world, hero) ? 'win' : 'incomplete')
  return { frames, outcome, final: hero, collected: popcount(hero.mask) }
}
