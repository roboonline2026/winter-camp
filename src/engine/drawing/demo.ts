import { bbox, center, type DNode, ln, type Pt } from './nodes'

/** Құрал анимациясының сценарийі. Уақыттың таза функциясы, сондықтан кідіртуге, қайталауға, жылдамдатуға болады. */
export type DemoAction =
  | { a: 'ui'; target: string }
  | { a: 'drag'; node: DNode }
  | { a: 'stroke'; pts: Pt[]; stroke: string; sw: number }
  | { a: 'tap'; at: Pt; patch?: Record<string, Partial<DNode>>; remove?: string; add?: DNode[]; top?: string }
  | { a: 'tween'; id: string; to: Partial<Pick<DNode, 'x' | 'y' | 'w' | 'h' | 'rot'>>; grab?: 'center' | 'se' | 'rot' }
  | { a: 'effect'; remove?: string; add?: DNode[]; top?: string; bottom?: string; patch?: Record<string, Partial<DNode>> }
  | { a: 'wait'; s: number }

export type Where = { kind: 'ui'; target: string } | { kind: 'canvas'; p: Pt }
export interface DemoFrame { nodes: DNode[]; from: Where; to: Where; k: number; press: boolean; target: string | null; done: boolean }

const TRAVEL = 0.9
const dur = (a: DemoAction) => a.a === 'wait' ? a.s : a.a === 'effect' ? 0.5 : a.a === 'ui' ? 1.5 : a.a === 'tap' ? 1.6 : a.a === 'stroke' ? 2.6 : 2.4
export const demoLength = (as: DemoAction[]) => as.reduce((s, a) => s + dur(a), 0) + 0.8
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const handle = (n: DNode, g: 'center' | 'se' | 'rot' = 'center'): Pt => {
  const b = bbox(n)
  if (g === 'rot') { const c = center(n), r = n.h / 2 + 34, q = (n.rot * Math.PI) / 180; return [c[0] + r * Math.sin(q), c[1] - r * Math.cos(q)] }
  return g === 'se' ? [b.x + b.w, b.y + b.h] : center(n)
}
const apply = (ns: DNode[], a: { patch?: Record<string, Partial<DNode>>; remove?: string; add?: DNode[]; top?: string; bottom?: string }) => {
  let out = ns.filter((n) => n.id !== a.remove).map((n) => (a.patch?.[n.id] ? { ...n, ...a.patch[n.id] } : n))
  if (a.add) out = [...out, ...a.add]
  if (a.top) out = [...out.filter((n) => n.id !== a.top), ...out.filter((n) => n.id === a.top)]
  if (a.bottom) out = [...out.filter((n) => n.id === a.bottom), ...out.filter((n) => n.id !== a.bottom)]
  return out
}

export function demoAt(actions: DemoAction[], seed: DNode[], t: number): DemoFrame {
  let nodes = seed
  let at: Where = { kind: 'canvas', p: [520, 540] }
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i], d = dur(a), live = t < d
    const travel = clamp(t / TRAVEL), work = clamp((t - TRAVEL) / Math.max(0.1, d - TRAVEL - 0.25))
    const go = (to: Where, target: string | null = null, press = t > TRAVEL): DemoFrame => ({ nodes, from: at, to, k: ease(travel), press, target, done: false })
    const on = (p: Pt): DemoFrame => ({ nodes, from: { kind: 'canvas', p }, to: { kind: 'canvas', p }, k: 1, press: true, target: null, done: false })
    if (a.a === 'ui') {
      const w: Where = { kind: 'ui', target: a.target }
      if (live) return go(w, a.target)
      at = w
    } else if (a.a === 'drag') {
      const s: Pt = [a.node.x, a.node.y], k = ease(work)
      const e: Pt = [a.node.x + a.node.w * k, a.node.y + a.node.h * k]
      if (live) {
        if (travel < 1) return go({ kind: 'canvas', p: s }, null, false)
        const f = on(e)
        return { ...f, nodes: [...nodes, { ...a.node, w: Math.max(1, a.node.w * k), h: Math.max(1, a.node.h * k) }] }
      }
      nodes = [...nodes, a.node]; at = { kind: 'canvas', p: [a.node.x + a.node.w, a.node.y + a.node.h] }
    } else if (a.a === 'stroke') {
      const c = Math.max(2, Math.ceil(a.pts.length * work)), part = a.pts.slice(0, c)
      if (live) return travel < 1 ? go({ kind: 'canvas', p: a.pts[0] }, null, false) : { ...on(part[part.length - 1]), nodes: [...nodes, ln(part, a.stroke, a.sw, { id: 'demo-stroke' })] }
      nodes = [...nodes, ln(a.pts, a.stroke, a.sw, { id: `demo-${i}` })]; at = { kind: 'canvas', p: a.pts[a.pts.length - 1] }
    } else if (a.a === 'tap') {
      if (live) { const f = go({ kind: 'canvas', p: a.at }); return t > TRAVEL + 0.2 ? { ...f, nodes: apply(nodes, a) } : f }
      nodes = apply(nodes, a); at = { kind: 'canvas', p: a.at }
    } else if (a.a === 'tween') {
      const n = nodes.find((k) => k.id === a.id)
      if (n) {
        const k = ease(work), mix = (key: 'x' | 'y' | 'w' | 'h' | 'rot') => n[key] + ((a.to[key] ?? n[key]) - n[key]) * k
        const m = { ...n, x: mix('x'), y: mix('y'), w: mix('w'), h: mix('h'), rot: mix('rot') }
        const p = handle(m, a.grab)
        if (live) return travel < 1 ? go({ kind: 'canvas', p: handle(n, a.grab) }, null, false) : { ...on(p), nodes: nodes.map((q) => (q.id === a.id ? m : q)) }
        nodes = nodes.map((q) => (q.id === a.id ? { ...q, ...a.to } : q)); at = { kind: 'canvas', p }
      }
    } else if (a.a === 'effect') nodes = apply(nodes, a)
    if (live) return { nodes, from: at, to: at, k: 1, press: false, target: null, done: false }
    t -= d
  }
  return { nodes, from: at, to: at, k: 1, press: false, target: null, done: t > 0.8 }
}
