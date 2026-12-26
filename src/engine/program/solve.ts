import type { Hero, SimpleType, World } from './types'
import { fullMask, isGoal, MAX_CRYSTALS, startHero, step } from './world'

const key = (h: Hero) => h.x + h.y * 32 + h.dir * 1024 + h.mask * 4096
const CMDS: SimpleType[] = ['forward', 'left', 'right']

/** Ең қысқа командалар тізбегі (BFS). Шешім жоқ болса – null. */
export function solve(w: World, from: Hero = startHero(w)): SimpleType[] | null {
  if (!w.finish || w.start.x < 0) return null
  if (isGoal(w, from)) return []
  const prev = new Map<number, { p: number; c: SimpleType }>()
  const root = key(from)
  prev.set(root, { p: -1, c: 'forward' })
  let layer: Hero[] = [from]
  while (layer.length) {
    const next: Hero[] = []
    for (const h of layer) for (const c of CMDS) {
      const n = step(w, h, c)
      if (!n) continue
      const k = key(n)
      if (prev.has(k)) continue
      prev.set(k, { p: key(h), c })
      if (isGoal(w, n)) {
        const out: SimpleType[] = []
        for (let q = k; q !== root;) { const e = prev.get(q)!; out.push(e.c); q = e.p }
        return out.reverse()
      }
      next.push(n)
    }
    layer = next
  }
  return null
}

export type MapProblem =
  | 'no-start' | 'no-finish' | 'too-many-crystals' | 'finish-unreachable' | 'crystal-unreachable' | null

/** Оқушы жасаған картаның неге өтілмейтінін түсіндіруге керек. */
export function checkMap(w: World): { problem: MapProblem; cell?: { x: number; y: number }; steps?: number } {
  if (w.start.x < 0) return { problem: 'no-start' }
  if (!w.finish) return { problem: 'no-finish' }
  if (w.crystals.length > MAX_CRYSTALS) return { problem: 'too-many-crystals' }
  const reach = new Set<string>()
  const q: [number, number][] = [[w.start.x, w.start.y]]
  while (q.length) {
    const [x, y] = q.pop()!
    if (reach.has(`${x},${y}`)) continue
    reach.add(`${x},${y}`)
    for (const dir of [0, 1, 2, 3] as const) {
      const n = step(w, { x, y, dir, mask: 0 }, 'forward')
      if (n) q.push([n.x, n.y])
    }
  }
  if (!reach.has(`${w.finish.x},${w.finish.y}`)) return { problem: 'finish-unreachable', cell: w.finish }
  const lost = w.crystals.find((c) => !reach.has(`${c.x},${c.y}`))
  if (lost) return { problem: 'crystal-unreachable', cell: lost }
  return { problem: null, steps: solve(w)?.length }
}
export { fullMask }
