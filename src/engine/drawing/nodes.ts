export type Pt = [number, number]
export type NodeType = 'path' | 'line' | 'ellipse' | 'rect' | 'triangle' | 'polygon' | 'group'

/** Сурет – осындай нысандардың тізімі. Барлық геометрия w×h қорабына қатысты, сондықтан өлшемін өзгерту оңай. */
export interface DNode {
  id: string
  type: NodeType
  x: number; y: number; w: number; h: number
  rot: number
  fill: string | null
  stroke: string | null
  sw: number
  /** 0..1 аралығындағы нүктелер */
  pts?: Pt[]
  round?: number
  children?: DNode[]
  gw?: number; gh?: number
  /** Өшіргіш іздері (0..1 нүктелер, радиусы нақты өлшеммен) */
  erase?: { pts: Pt[]; r: number }[]
}
export interface Box { x: number; y: number; w: number; h: number }
export const CANVAS = 600

let n = 0
export const nid = () => `n${Date.now().toString(36)}${(n++).toString(36)}`
const r1 = (v: number) => Math.round(v * 100) / 100

/* ── Құрастырушылар ───────────────────────────── */
type Opt = Partial<Pick<DNode, 'id' | 'stroke' | 'sw' | 'rot' | 'round' | 'fill'>>
const base = (o: Opt) => ({ id: nid(), rot: 0, stroke: null, sw: 0, ...o })
export const el = (cx: number, cy: number, rx: number, ry: number, fill: string | null, o: Opt = {}): DNode =>
  ({ type: 'ellipse', x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2, fill, ...base(o) })
export const rc = (x: number, y: number, w: number, h: number, fill: string | null, o: Opt = {}): DNode =>
  ({ type: 'rect', x, y, w, h, fill, ...base(o) })
export const tr = (x: number, y: number, w: number, h: number, fill: string | null, o: Opt = {}): DNode =>
  ({ type: 'triangle', x, y, w, h, fill, ...base(o) })
export function poly(points: Pt[], fill: string | null, o: Opt = {}, type: NodeType = 'polygon'): DNode {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  const w = Math.max(1, Math.max(...xs) - x), h = Math.max(1, Math.max(...ys) - y)
  return { type, x, y, w, h, fill, ...base(o), pts: points.map(([a, b]) => [(a - x) / w, (b - y) / h]) }
}
export const ln = (points: Pt[], stroke: string, sw = 8, o: Opt = {}): DNode =>
  poly(points, null, { stroke, sw, ...o }, points.length === 2 ? 'line' : 'path')

export function fromDrag(type: 'ellipse' | 'rect' | 'triangle', a: Pt, b: Pt, square: boolean, style: Opt): DNode {
  let w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1])
  if (square) w = h = Math.max(w, h)
  const x = b[0] < a[0] ? a[0] - w : a[0], y = b[1] < a[1] ? a[1] - h : a[1]
  return { type, x, y, w: Math.max(1, w), h: Math.max(1, h), fill: null, ...base(style) }
}

/* ── Геометрия ────────────────────────────────── */
export const center = (n: Box): Pt => [n.x + n.w / 2, n.y + n.h / 2]
export function rotate(p: Pt, c: Pt, deg: number): Pt {
  const a = (deg * Math.PI) / 180, s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]
  return [c[0] + x * k - y * s, c[1] + x * s + y * k]
}
export const toLocal = (n: DNode, p: Pt): Pt => {
  const q = rotate(p, center(n), -n.rot)
  return [q[0] - n.x, q[1] - n.y]
}
export function bbox(n: DNode): Box {
  if (!n.rot) return { x: n.x, y: n.y, w: n.w, h: n.h }
  const c = center(n)
  const ps = ([[n.x, n.y], [n.x + n.w, n.y], [n.x + n.w, n.y + n.h], [n.x, n.y + n.h]] as Pt[]).map((p) => rotate(p, c, n.rot))
  const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}
export function unionBox(ns: DNode[]): Box {
  const bs = ns.map(bbox)
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y))
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y }
}
const segDist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
export const polyDist = (p: Pt, pts: Pt[]) =>
  pts.length === 1 ? Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1])
    : pts.slice(1).reduce((m, b, i) => Math.min(m, segDist(p, pts[i], b)), Infinity)
export function inPoly([x, y]: Pt, ps: Pt[]) {
  let c = false
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const [xi, yi] = ps[i], [xj, yj] = ps[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
export const localPts = (n: DNode): Pt[] => (n.pts ?? []).map(([a, b]) => [a * n.w, b * n.h])
export const absPts = (n: DNode): Pt[] => localPts(n).map(([a, b]) => rotate([a + n.x, b + n.y], center(n), n.rot))
export const pathLength = (ps: Pt[]) => ps.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ps[i][0], p[1] - ps[i][1]), 0)

/** Еркін сызылған сызықтың екі ұшы түйісіп тұр ма? */
export function isClosed(n: DNode): boolean {
  if (n.type === 'line') return false
  if (n.type !== 'path') return true
  const p = localPts(n)
  if (p.length < 4) return false
  const gap = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1])
  return gap <= Math.max(18, n.sw * 1.5) && pathLength(p) > 80
}
function erasedAt(n: DNode, l: Pt) {
  return !!n.erase?.some((e) => polyDist(l, e.pts.map(([a, b]) => [a * n.w, b * n.h] as Pt)) <= e.r)
}
export function hits(n: DNode, p: Pt, slop = 8): boolean {
  const l = toLocal(n, p)
  if (erasedAt(n, l)) return false
  const [x, y] = l
  const near = (ps: Pt[]) => polyDist(l, ps) <= n.sw / 2 + slop
  switch (n.type) {
    case 'group': {
      const kx = (n.gw ?? n.w) / n.w, ky = (n.gh ?? n.h) / n.h
      return !!n.children?.some((c) => hits(c, [x * kx, y * ky], slop))
    }
    case 'line': return near(localPts(n))
    case 'path': return near(localPts(n)) || ((isClosed(n) || !!n.fill) && inPoly(l, localPts(n)))
    case 'polygon': return inPoly(l, localPts(n)) || near([...localPts(n), localPts(n)[0]])
    case 'triangle': return inPoly(l, [[n.w / 2, 0], [n.w, n.h], [0, n.h]])
    case 'ellipse': {
      const a = n.w / 2 + n.sw / 2, b = n.h / 2 + n.sw / 2
      return ((x - n.w / 2) / a) ** 2 + ((y - n.h / 2) / b) ** 2 <= 1
    }
    default: return x >= -n.sw / 2 && y >= -n.sw / 2 && x <= n.w + n.sw / 2 && y <= n.h + n.sw / 2
  }
}
export const hitTest = (ns: DNode[], p: Pt): DNode | undefined => [...ns].reverse().find((n) => hits(n, p))

/** Нысанның қанша бөлігі өшірілгенін (0..1) есептейді. */
export function erasedShare(n: DNode): number {
  if (!n.erase?.length) return 0
  const clean = { ...n, erase: undefined }
  const pts: Pt[] = []
  if (n.type === 'line' || (n.type === 'path' && !n.fill)) {
    const p = localPts(n)
    for (let i = 1; i < p.length; i++) for (let k = 0; k <= 8; k++)
      pts.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / 8, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / 8])
  } else
    for (let i = 0.5; i < 14; i++) for (let j = 0.5; j < 14; j++) {
      const l: Pt = [(i / 14) * n.w, (j / 14) * n.h]
      const abs = rotate([l[0] + n.x, l[1] + n.y], center(n), n.rot)
      if (hits(clean, abs, 0)) pts.push(l)
    }
  return pts.length ? pts.filter((p) => erasedAt(n, p)).length / pts.length : 0
}
/** Өшіргішпен жүріп өту: із қалдырады, түгел өшкен нысанды алып тастайды. */
export function eraseStroke(ns: DNode[], stroke: Pt[], r: number): DNode[] {
  return ns.flatMap((n) => {
    const b = bbox(n), m = r + n.sw
    const touch = stroke.some(([x, y]) => x > b.x - m && y > b.y - m && x < b.x + b.w + m && y < b.y + b.h + m)
    if (!touch) return [n]
    const pts = stroke.map((p) => { const l = toLocal(n, p); return [l[0] / n.w, l[1] / n.h] as Pt })
    const next = { ...n, erase: [...(n.erase ?? []), { pts, r }] }
    return erasedShare(next) > 0.93 ? [] : [next]
  })
}

/* ── Топтау ───────────────────────────────────── */
export function group(ns: DNode[]): DNode {
  const b = unionBox(ns)
  return { id: nid(), type: 'group', ...b, rot: 0, fill: null, stroke: null, sw: 0, gw: b.w, gh: b.h,
    children: ns.map((n) => ({ ...n, x: n.x - b.x, y: n.y - b.y })) }
}
export function ungroup(g: DNode): DNode[] {
  const sx = g.w / (g.gw ?? g.w), sy = g.h / (g.gh ?? g.h), c = center(g)
  return (g.children ?? []).map((n) => {
    const w = n.w * sx, h = n.h * sy
    const mid = rotate([g.x + (n.x + n.w / 2) * sx, g.y + (n.y + n.h / 2) * sy], c, g.rot)
    return { ...n, id: nid(), w, h, x: mid[0] - w / 2, y: mid[1] - h / 2, rot: n.rot + g.rot, sw: n.sw * Math.min(sx, sy) }
  })
}
export const clone = (n: DNode, dx = 0, dy = 0): DNode =>
  ({ ...n, id: nid(), x: n.x + dx, y: n.y + dy, children: n.children?.map((c) => clone(c)) })
export function recolor(n: DNode, fill: string): DNode {
  if (n.type === 'group') return { ...n, children: n.children?.map((c) => recolor(c, fill)) }
  return n.type === 'line' || (n.type === 'path' && !isClosed(n) && !n.fill) ? { ...n, stroke: fill } : { ...n, fill }
}

/* ── SVG мәтіні: экранда да, PNG экспортта да осы қолданылады ── */
const col = (c: string | null) => (c && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : 'none')
const safe = (s: string) => s.replace(/[^\w-]/g, '')
export function smooth(ps: Pt[]): string {
  if (!ps.length) return ''
  const s = `M${r1(ps[0][0])} ${r1(ps[0][1])}`
  if (ps.length === 1) return `${s}l0.01 0`
  if (ps.length === 2) return `${s}L${r1(ps[1][0])} ${r1(ps[1][1])}`
  let d = s
  for (let i = 1; i < ps.length - 1; i++)
    d += `Q${r1(ps[i][0])} ${r1(ps[i][1])} ${r1((ps[i][0] + ps[i + 1][0]) / 2)} ${r1((ps[i][1] + ps[i + 1][1]) / 2)}`
  const e = ps[ps.length - 1]
  return `${d}L${r1(e[0])} ${r1(e[1])}`
}
export function nodeSvg(n: DNode, prefix = ''): string {
  const { w, h } = n
  const paint = `fill="${col(n.fill)}" stroke="${col(n.stroke)}" stroke-width="${r1(n.stroke ? n.sw : 0)}" stroke-linecap="round" stroke-linejoin="round"`
  const P = localPts(n)
  let body = ''
  if (n.type === 'ellipse') body = `<ellipse cx="${r1(w / 2)}" cy="${r1(h / 2)}" rx="${r1(w / 2)}" ry="${r1(h / 2)}" ${paint}/>`
  else if (n.type === 'rect') body = `<rect width="${r1(w)}" height="${r1(h)}" rx="${r1(n.round ?? 0)}" ${paint}/>`
  else if (n.type === 'triangle') body = `<path d="M${r1(w / 2)} 0L${r1(w)} ${r1(h)}L0 ${r1(h)}Z" ${paint}/>`
  else if (n.type === 'polygon') body = `<path d="M${P.map((p) => p.map(r1).join(' ')).join('L')}Z" ${paint}/>`
  else if (n.type === 'group')
    body = `<g transform="scale(${r1((w / (n.gw ?? w)) * 100) / 100} ${r1((h / (n.gh ?? h)) * 100) / 100})">${(n.children ?? []).map((c) => nodeSvg(c, prefix)).join('')}</g>`
  else body = `<path d="${smooth(P)}${n.type === 'path' && isClosed(n) ? 'Z' : ''}" ${paint}/>`
  if (n.erase?.length) {
    const id = `e-${prefix}${safe(n.id)}`, m = 60 + n.sw
    body = `<mask id="${id}" maskUnits="userSpaceOnUse" x="${-m}" y="${-m}" width="${w + 2 * m}" height="${h + 2 * m}"><rect x="${-m}" y="${-m}" width="${w + 2 * m}" height="${h + 2 * m}" fill="#fff"/>${n.erase
      .map((e) => `<path d="${smooth(e.pts.map(([a, b]) => [a * w, b * h]))}" fill="none" stroke="#000" stroke-width="${r1(e.r * 2)}" stroke-linecap="round" stroke-linejoin="round"/>`)
      .join('')}</mask><g mask="url(#${id})">${body}</g>`
  }
  return `<g transform="translate(${r1(n.x)} ${r1(n.y)}) rotate(${r1(n.rot)} ${r1(w / 2)} ${r1(h / 2)})">${body}</g>`
}
export const docSvg = (ns: DNode[], size = CANVAS, view: Box = { x: 0, y: 0, w: CANVAS, h: CANVAS }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${Math.round((size * view.h) / view.w)}" viewBox="${view.x} ${view.y} ${view.w} ${view.h}">${ns.map((n) => nodeSvg(n)).join('')}</svg>`
