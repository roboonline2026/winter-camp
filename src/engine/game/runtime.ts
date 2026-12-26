import { flat } from './blocks'
import { type Cond, type Dir4, type EdgeId, type GameDoc, type GBlock, type GSprite, H, type Num, type Script, TICK, type VarId, W } from './types'

export interface Actor { def: GSprite; x: number; y: number; size: number; dir: Dir4; costume: number; shown: boolean; say: string | null; w: number; h: number }
export interface Input { keys: ReadonlySet<string>; clicks?: string[] }
export interface Game {
  doc: GameDoc; t: number; status: 'play' | 'win' | 'lose'; level: number
  vars: Record<VarId, number>; actors: Record<string, Actor>
  /** Соңғы кадрдағы дыбыстар; ойнатқыш оқып алады */
  sounds: string[]
  /** Қазір орындалып тұрған блок (скрипт бойынша) */
  active: Record<string, string>
  step: (input: Input) => void
}
interface Thread { key: string; gen: Generator<number>; wake: number }
/** Спрайттың 100%-дағы өлшемі: ұзын жағы 90 бірлік */
export type Dims = (s: GSprite) => { w: number; h: number }
export const BASE = 90
export const fitDims = (w: number, h: number) => { const k = BASE / Math.max(w, h, 1); return { w: w * k, h: h * k } }
/** Жанасу қорабы суреттен сәл кіші: «тимей тұрып соғылды» деген сезім болмайды */
const HIT = 0.72
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

export function createGame(doc: GameDoc, dims: Dims, rng: () => number = Math.random): Game {
  const actors: Record<string, Actor> = {}
  for (const s of doc.sprites) actors[s.id] = { def: s, x: s.x, y: s.y, size: s.size, dir: 'right', costume: 0, shown: true, say: null, ...dims(s) }
  const half = (a: Actor) => ({ w: (a.w * a.size) / 200, h: (a.h * a.size) / 200 })
  const here = (a: Actor) => a.shown && (!a.def.on?.length || a.def.on.includes(g.level))
  const place = (a: Actor, x: number, y: number) => { const q = half(a); a.x = clamp(x, Math.max(0, W - q.w)); a.y = clamp(y, Math.max(0, H - q.h)) }
  const num = (v: Num | undefined) => (Array.isArray(v) ? Math.round(Math.min(...v) + rng() * Math.abs(v[1] - v[0])) : (v ?? 0))
  const touches = (a: Actor, id: string) => {
    const b = actors[id]
    if (!b || a === b || !here(a) || !here(b)) return false
    const p = half(a), q = half(b)
    return Math.abs(a.x - b.x) < (p.w + q.w) * HIT && Math.abs(a.y - b.y) < (p.h + q.h) * HIT
  }
  const atEdge = (a: Actor, e: EdgeId) => {
    const q = half(a), r = a.x >= W - q.w - 0.5, l = a.x <= -W + q.w + 0.5, t = a.y >= H - q.h - 0.5, b = a.y <= -H + q.h + 0.5
    return { right: r, left: l, top: t, bottom: b, any: r || l || t || b }[e]
  }
  let keys: ReadonlySet<string> = new Set()
  const test = (a: Actor, c: Cond | undefined): boolean => {
    if (!c) return false
    if (c.t === 'touch') return touches(a, c.id)
    if (c.t === 'key') return keys.has(c.key)
    if (c.t === 'edge') return atEdge(a, c.e)
    const v = g.vars[c.v]
    return c.op === '<' ? v < c.n : c.op === '>' ? v > c.n : v === c.n
  }
  function* run(a: Actor, list: GBlock[], key: string): Generator<number> {
    for (const b of list) {
      if (g.status !== 'play') return
      g.active[key] = b.id
      switch (b.t) {
        case 'goto': place(a, num(b.n), num(b.m)); break
        case 'x': place(a, a.x + num(b.n), a.y); break
        case 'y': place(a, a.x, a.y + num(b.n)); break
        case 'glide': {
          const x0 = a.x, y0 = a.y, x1 = num(b.n), y1 = num(b.m), n = Math.max(1, Math.round(Math.max(0, num(b.k)) / TICK))
          for (let i = 1; i <= n; i++) { place(a, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n); yield 0 }
          break
        }
        case 'step': { const n = num(b.n); place(a, a.x + (a.dir === 'right' ? n : a.dir === 'left' ? -n : 0), a.y + (a.dir === 'up' ? n : a.dir === 'down' ? -n : 0)); break }
        case 'dir': a.dir = (b.s as Dir4) ?? 'right'; break
        case 'bounce':
          if (a.dir === 'right' && atEdge(a, 'right')) a.dir = 'left'
          else if (a.dir === 'left' && atEdge(a, 'left')) a.dir = 'right'
          else if (a.dir === 'up' && atEdge(a, 'top')) a.dir = 'down'
          else if (a.dir === 'down' && atEdge(a, 'bottom')) a.dir = 'up'
          break
        case 'chase': { const o = actors[b.s ?? '']; if (o && o !== a) { const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy), n = num(b.n); if (d > 0.5) { const k = Math.min(1, n / d); place(a, a.x + dx * k, a.y + dy * k) } } break }
        case 'say': a.say = b.s || '…'; yield Math.max(0.1, num(b.n)); a.say = null; break
        case 'costume': a.costume = 1 - a.costume; break
        case 'size': a.size = Math.max(10, Math.min(400, num(b.n))); place(a, a.x, a.y); break
        case 'show': a.shown = true; break
        case 'hide': a.shown = false; break
        case 'sound': g.sounds.push(b.s ?? 'bell'); break
        case 'wait': yield Math.max(0, num(b.n)); break
        case 'repeat': { const n = Math.min(500, num(b.n)); for (let i = 0; i < n; i++) { yield* run(a, b.body ?? [], key); g.active[key] = b.id; yield 0 } break }
        case 'forever': while (g.status === 'play') { yield* run(a, b.body ?? [], key); g.active[key] = b.id; yield 0 } break
        case 'if': if (test(a, b.c)) yield* run(a, b.body ?? [], key); break
        case 'ifelse': yield* run(a, (test(a, b.c) ? b.body : b.alt) ?? [], key); break
        case 'set': g.vars[(b.s as VarId) ?? 'score'] = num(b.n); break
        case 'add': g.vars[(b.s as VarId) ?? 'score'] += num(b.n); break
        case 'next':
          if (g.level >= doc.bgs.length) { g.status = 'win'; return }
          g.level++
          for (const o of Object.values(actors)) if (o.def.look === 'hero') { o.x = o.def.x; o.y = o.def.y }
          fire('level', (s) => s.n === g.level)
          break
        case 'win': g.status = 'win'; return
        case 'lose': g.status = 'lose'; return
      }
    }
  }
  const all: { a: Actor; s: Script }[] = doc.sprites.flatMap((d) => d.scripts.map((s) => ({ a: actors[d.id], s })))
  let threads: Thread[] = []
  const last: Record<string, number> = {}, was: Record<string, boolean> = {}
  const start = (a: Actor, s: Script) => { if (!threads.some((t) => t.key === s.id)) { threads.push({ key: s.id, gen: run(a, s.body, s.id), wake: 0 }); last[s.id] = g.t } }
  const fire = (hat: Script['hat'], ok: (s: Script, a: Actor) => boolean) => { for (const { a, s } of all) if (s.hat === hat && ok(s, a)) start(a, s) }

  const g: Game = {
    doc, t: 0, status: 'play', level: 1, vars: { score: 0, lives: 0, time: 0 }, actors, sounds: [], active: {},
    step(input) {
      g.sounds = []
      if (g.status !== 'play') return
      keys = input.keys
      if (g.t === 0) { fire('start', () => true); fire('level', (s) => s.n === 1) }
      fire('key', (s, a) => here(a) && keys.has(s.s ?? '') && g.t - (last[s.id] ?? -1) >= TICK * 1.9)
      if (input.clicks?.length) fire('click', (_, a) => here(a) && input.clicks!.includes(a.def.id))
      for (const { a, s } of all) if (s.hat === 'touch') { const on = touches(a, s.s ?? ''); if (on && !was[s.id]) start(a, s); was[s.id] = on }
      const now = g.t
      // Жаңа тізім: орындау кезінде 'next' жаңа ағын қоса алады
      for (const th of [...threads]) {
        if (now + 1e-6 < th.wake) continue
        const r = th.gen.next()
        if (r.done) { threads = threads.filter((x) => x !== th); delete g.active[th.key] } else th.wake = r.value > 0 ? now + r.value : 0
        if ((g.status as string) !== 'play') { threads = []; g.active = {}; break }
      }
      g.t += TICK
    },
  }
  return g
}
/** Ойында қолданылған айнымалылар ғана экранға шығады */
export function usedVars(doc: GameDoc): VarId[] {
  const bs = doc.sprites.flatMap((s) => s.scripts.flatMap((k) => flat(k.body)))
  return (['score', 'lives', 'time'] as const).filter((v) => bs.some((b) => ((b.t === 'set' || b.t === 'add') && b.s === v) || (b.c?.t === 'var' && b.c.v === v)))
}
export function usedKeys(doc: GameDoc): string[] {
  const k = new Set<string>()
  for (const s of doc.sprites) for (const c of s.scripts) { if (c.hat === 'key' && c.s) k.add(c.s); for (const b of flat(c.body)) if (b.c?.t === 'key') k.add(b.c.key) }
  return ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'Space'].filter((x) => k.has(x))
}

/* ── Экрансыз сынау: тапсырма тексеруі мен автоматты тесттер ── */
export interface Snap { t: number; status: Game['status']; level: number; vars: Record<VarId, number>; sounds: string[]; s: Record<string, { x: number; y: number; size: number; costume: number; shown: boolean; say: string | null; dir: Dir4 }> }
/** [қай секундтан, қай секундқа дейін, перне] */
export type KeySpan = [number, number, string]
export interface Play { until: number; keys?: KeySpan[]; clicks?: [number, string][]; pilot?: (g: Game) => string[]; seed?: number }
export const seeded = (s = 7) => () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
export function simulate(doc: GameDoc, dims: Dims, p: Play): Snap[] {
  const g = createGame(doc, dims, seeded(p.seed)), out: Snap[] = []
  const snap = () => out.push({ t: g.t, status: g.status, level: g.level, vars: { ...g.vars }, sounds: g.sounds, s: Object.fromEntries(Object.entries(g.actors).map(([k, a]) => [k, { x: a.x, y: a.y, size: a.size, costume: a.costume, shown: a.shown, say: a.say, dir: a.dir }])) })
  while (g.t < p.until && g.status === 'play') {
    const keys = new Set([...(p.keys ?? []).filter(([a, b]) => g.t >= a && g.t < b).map((k) => k[2]), ...(p.pilot?.(g) ?? [])])
    g.step({ keys, clicks: p.clicks?.filter(([t]) => t >= g.t && t < g.t + TICK).map((c) => c[1]) }); snap()
  }
  return out
}
