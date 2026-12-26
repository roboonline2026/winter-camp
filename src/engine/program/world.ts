import type { Dir, Hero, MapSpec, World } from './types'

export const DX = [0, 1, 0, -1]
export const DY = [-1, 0, 1, 0]
export const SOLID = new Set(['T', 'O', 'W'])
export const MAX_CRYSTALS = 8

export function buildWorld(spec: MapSpec): World {
  const cells = spec.map.map((r) => [...r])
  const w = Math.max(0, ...cells.map((r) => r.length))
  let start = { x: -1, y: -1, dir: spec.dir }
  let finish: World['finish'] = null
  const crystals: World['crystals'] = []
  cells.forEach((row, y) =>
    row.forEach((c, x) => {
      if (c === 'S' || c === 'X') start = { x, y, dir: spec.dir }
      if (c === 'F' || c === 'X') finish = { x, y }
      if (c === '*') crystals.push({ x, y })
    }),
  )
  return { w, h: cells.length, cells, start, finish, crystals }
}

export const startHero = (w: World): Hero => ({ ...w.start, mask: 0 })
export const cellAt = (w: World, x: number, y: number) => w.cells[y]?.[x]
export const blocked = (w: World, x: number, y: number) => {
  const c = cellAt(w, x, y)
  return c === undefined || SOLID.has(c)
}
export const fullMask = (w: World) => (1 << w.crystals.length) - 1
export const isGoal = (w: World, h: Hero) =>
  !!w.finish && h.x === w.finish.x && h.y === w.finish.y && h.mask === fullMask(w)

export function step(w: World, h: Hero, cmd: 'forward' | 'left' | 'right'): Hero | null {
  if (cmd === 'left') return { ...h, dir: ((h.dir + 3) % 4) as Dir }
  if (cmd === 'right') return { ...h, dir: ((h.dir + 1) % 4) as Dir }
  const x = h.x + DX[h.dir], y = h.y + DY[h.dir]
  if (blocked(w, x, y)) return null
  const i = w.crystals.findIndex((c) => c.x === x && c.y === y)
  return { x, y, dir: h.dir, mask: i >= 0 ? h.mask | (1 << i) : h.mask }
}

/** Кіші балаларға картаның бос шетін қиып, ірірек көрсетеді. Бір қатар шекара қалады. */
export function cropMap(map: string[], margin = 1): string[] {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1
  map.forEach((r, y) => [...r].forEach((c, x) => {
    if (SOLID.has(c)) return
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }))
  if (x1 < 0) return map
  return map
    .slice(Math.max(0, y0 - margin), y1 + margin + 1)
    .map((r) => r.slice(Math.max(0, x0 - margin), x1 + margin + 1))
}
