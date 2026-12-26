import { type Box, CANVAS, type DNode, docSvg, poly, type Pt } from './nodes'

export async function svgToCanvas(svg: string, w: number, h: number): Promise<HTMLCanvasElement> {
  const img = new Image()
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  try {
    await new Promise<void>((ok, no) => { img.onload = () => ok(); img.onerror = () => no(new Error('svg')); img.src = url })
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d', { willReadFrequently: true })!.drawImage(img, 0, 0, w, h)
    return c
  } finally { URL.revokeObjectURL(url) }
}

/** Мөлдір емес пиксельдердің шегі */
export function alphaBox(d: { data: ArrayLike<number>; width: number; height: number }, min = 8): Box | null {
  let x0 = d.width, y0 = d.height, x1 = -1, y1 = -1
  for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++)
    if (d.data[(y * d.width + x) * 4 + 3] > min) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}
export interface Sprite { url: string; w: number; h: number; /** бос пиксельдердің үлесі */ clear: number; color: string }

/** Суретті мөлдір, шеті қиылған спрайтқа айналдырады. */
export async function makeSprite(nodes: DNode[], max = 420): Promise<Sprite | null> {
  if (!nodes.length) return null
  const c = await svgToCanvas(docSvg(nodes), CANVAS, CANVAS)
  const d = c.getContext('2d')!.getImageData(0, 0, CANVAS, CANVAS)
  const b = alphaBox(d)
  if (!b) return null
  let r = 0, g = 0, bl = 0, n = 0
  for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] > 128) { r += d.data[i]; g += d.data[i + 1]; bl += d.data[i + 2]; n++ }
  const pad = 6
  const view = { x: b.x - pad, y: b.y - pad, w: b.w + pad * 2, h: b.h + pad * 2 }
  const k = max / Math.max(view.w, view.h)
  const w = Math.round(view.w * k), h = Math.round(view.h * k)
  const out = await svgToCanvas(docSvg(nodes, w, view), w, h)
  const hex = (v: number) => Math.round(v / Math.max(1, n)).toString(16).padStart(2, '0')
  return { url: out.toDataURL('image/png'), w, h, clear: 1 - n / (CANVAS * CANVAS), color: `#${hex(r)}${hex(g)}${hex(bl)}` }
}
/** Екі костюмді бір қорапта салады: ауысқанда кейіпкер секірмейді. */
export async function makePair(a: DNode[], b: DNode[], max = 420): Promise<{ urls: [string, string]; w: number; h: number } | null> {
  const box = async (ns: DNode[]) => alphaBox((await svgToCanvas(docSvg(ns), CANVAS, CANVAS)).getContext('2d')!.getImageData(0, 0, CANVAS, CANVAS))
  const p = await box(a), q = await box(b)
  if (!p || !q) return null
  const x = Math.min(p.x, q.x) - 6, y = Math.min(p.y, q.y) - 6, view = { x, y, w: Math.max(p.x + p.w, q.x + q.w) + 6 - x, h: Math.max(p.y + p.h, q.y + q.h) + 6 - y }
  const k = max / Math.max(view.w, view.h), w = Math.round(view.w * k), h = Math.round(view.h * k)
  const url = async (ns: DNode[]) => (await svgToCanvas(docSvg(ns, w, view), w, h)).toDataURL('image/png')
  return { urls: [await url(a), await url(b)], w, h }
}
export function download(url: string, name: string) {
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.append(a); a.click(); a.remove()
}

/* ── Шелек құралы: сызықтармен қоршалған аймақты табу ── */
export type FloodResult = { ok: true; pts: Pt[] } | { ok: false; leak: boolean }
export function flood(d: { data: ArrayLike<number>; width: number; height: number }, sx: number, sy: number): FloodResult {
  const { width: w, height: h, data } = d
  sx = Math.round(sx); sy = Math.round(sy)
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return { ok: false, leak: true }
  const wall = (i: number) => data[i * 4 + 3] > 100
  if (wall(sy * w + sx)) return { ok: false, leak: false }
  const seen = new Uint8Array(w * h), q = [sy * w + sx]
  seen[q[0]] = 1
  let count = 0
  while (q.length) {
    const i = q.pop()!, x = i % w, y = (i - x) / w
    count++
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) return { ok: false, leak: true }
    for (const j of [i - 1, i + 1, i - w, i + w]) if (!seen[j] && !wall(j)) { seen[j] = 1; q.push(j) }
  }
  if (count < 12) return { ok: false, leak: false }
  // Сызық астында саңылау қалмас үшін 2 пиксельге кеңейту
  let grown = seen
  for (let k = 0; k < 2; k++) {
    const g = new Uint8Array(grown)
    for (let i = w; i < w * (h - 1); i++) if (grown[i]) g[i - 1] = g[i + 1] = g[i - w] = g[i + w] = 1
    grown = g
  }
  return { ok: true, pts: simplify(trace(grown, w, h), 0.8) }
}
/** Мур көршілері бойынша сыртқы контур */
function trace(m: Uint8Array, w: number, h: number): Pt[] {
  const s = m.indexOf(1), out: Pt[] = []
  const N = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]]
  let x = s % w, y = Math.floor(s / w), dir = 0
  const x0 = x, y0 = y
  for (let guard = 0; guard < w * h; guard++) {
    out.push([x, y])
    let found = false
    for (let k = 0; k < 8; k++) {
      const e = (dir + k) % 8, a = x + N[e][0], b = y + N[e][1]
      if (a >= 0 && b >= 0 && a < w && b < h && m[b * w + a]) { x = a; y = b; dir = (e + 5) % 8; found = true; break }
    }
    if (!found || (x === x0 && y === y0)) break
  }
  return out
}
export function simplify(ps: Pt[], tol: number): Pt[] {
  if (ps.length < 3) return ps
  const keep = new Uint8Array(ps.length)
  keep[0] = keep[ps.length - 1] = 1
  const st: [number, number][] = [[0, ps.length - 1]]
  while (st.length) {
    const [a, b] = st.pop()!
    let m = tol, k = -1
    const [ax, ay] = ps[a], dx = ps[b][0] - ax, dy = ps[b][1] - ay, L = Math.hypot(dx, dy)
    for (let i = a + 1; i < b; i++) {
      const d = L < 1e-6 ? Math.hypot(ps[i][0] - ax, ps[i][1] - ay) : Math.abs(dy * (ps[i][0] - ax) - dx * (ps[i][1] - ay)) / L
      if (d > m) { m = d; k = i }
    }
    if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]) }
  }
  return ps.filter((_, i) => keep[i])
}
export async function floodNode(nodes: DNode[], p: Pt, fill: string): Promise<DNode | 'leak' | null> {
  const S = 300, k = CANVAS / S
  const c = await svgToCanvas(docSvg(nodes, S), S, S)
  const r = flood(c.getContext('2d')!.getImageData(0, 0, S, S), p[0] / k, p[1] / k)
  if (!r.ok) return r.leak ? 'leak' : null
  return poly(r.pts.map(([x, y]) => [x * k, y * k]), fill)
}
