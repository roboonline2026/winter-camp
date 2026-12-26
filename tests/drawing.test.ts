import { describe, expect, it } from 'vitest'
import { absPts, bbox, clone, docSvg, el, erasedShare, eraseStroke, fromDrag, group, hits, hitTest, isClosed, ln, poly, type Pt, rc, tr, ungroup } from '@/engine/drawing/nodes'
import { createEditor } from '@/engine/drawing/store'
import { alphaBox, flood } from '@/engine/drawing/raster'
import { snapBox } from '@/engine/drawing/snap'
import { contrast, isOrange, isWarm } from '@/engine/drawing/color'

const image = (w: number, h: number, on: (x: number, y: number) => boolean) => {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) data[(y * w + x) * 4 + 3] = 255
  return { data, width: w, height: h }
}

describe('пішіндер', () => {
  it('сүйреу кез келген бағытта жұмыс істейді', () => {
    expect(fromDrag('rect', [100, 100], [40, 60], false, {})).toMatchObject({ x: 40, y: 60, w: 60, h: 40 })
    expect(fromDrag('ellipse', [0, 0], [50, 20], true, {})).toMatchObject({ w: 50, h: 50 })
  })
  it('нүкте пішінге тиді ме', () => {
    expect(hits(el(100, 100, 50, 50, '#fff'), [100, 60])).toBe(true)
    expect(hits(el(100, 100, 50, 50, '#fff'), [55, 55])).toBe(false)
    expect(hits(tr(0, 0, 100, 100, '#fff'), [5, 5])).toBe(false)
    expect(hits(rc(0, 0, 100, 20, '#fff', { rot: 90 }), [50, 50])).toBe(true)
    expect(hits(ln([[0, 0], [100, 100]], '#000', 4), [50, 50])).toBe(true)
    expect(hits(ln([[0, 0], [100, 100]], '#000', 4), [90, 10])).toBe(false)
  })
  it('үстіңгі нысан таңдалады', () => {
    const a = rc(0, 0, 100, 100, '#fff'), b = el(50, 50, 20, 20, '#000')
    expect(hitTest([a, b], [50, 50])).toBe(b)
    expect(hitTest([a, b], [5, 5])).toBe(a)
  })
  it('ашық және тұйық сызық', () => {
    const c = Array.from({ length: 21 }, (_, i) => [100 + 50 * Math.cos((i * Math.PI) / 10), 100 + 50 * Math.sin((i * Math.PI) / 10)] as Pt)
    expect(isClosed(ln(c, '#000', 4))).toBe(true)
    expect(isClosed(ln(c.slice(0, 14), '#000', 4))).toBe(false)
  })
  it('топтау мен тарату нысандарды орнында қалдырады', () => {
    const a = rc(10, 10, 40, 40, '#fff'), b = rc(100, 50, 20, 60, '#000')
    const back = ungroup(group([a, b]))
    expect(back.map((n) => bbox(n))).toEqual([a, b].map((n) => bbox(n)))
    const g = group([a, b])
    expect(ungroup({ ...g, w: g.w * 2, h: g.h * 2 })[0]).toMatchObject({ w: 80, h: 80 })
  })
  it('SVG-ге зиянды мәтін өтпейді', () => {
    const s = docSvg([rc(0, 0, 10, 10, '"><script>alert(1)</script>')])
    expect(s).not.toContain('script')
  })
  it('көпбұрыш нүктелері сақталады', () => expect(absPts(poly([[10, 10], [60, 20], [30, 90]], '#fff'))).toEqual([[10, 10], [60, 20], [30, 90]]))
})
describe('өшіргіш', () => {
  it('жартылай өшіреді, түгел өшсе алып тастайды', () => {
    const l = ln([[0, 100], [200, 100]], '#000', 6)
    const half = eraseStroke([l], [[0, 100], [100, 100]], 15)
    expect(erasedShare(half[0])).toBeGreaterThan(0.4)
    expect(erasedShare(half[0])).toBeLessThan(0.7)
    expect(eraseStroke(half, [[90, 100], [200, 100]], 15)).toHaveLength(0)
    expect(hits(half[0], [30, 100])).toBe(false)
  })
})
describe('редактор', () => {
  it('қосу, қайтару, қайталау, көшіру, қабат, топ, жою', () => {
    const e = createEditor(), s = () => e.getState()
    const a = rc(0, 0, 50, 50, '#111111'), b = el(100, 100, 20, 20, '#222222')
    s().add(a); s().add(b)
    s().undo(); expect(s().nodes).toHaveLength(1)
    s().redo(); expect(s().nodes).toHaveLength(2)
    s().set({ sel: [a.id] }); s().layer('front')
    expect(s().nodes.map((n) => n.id)).toEqual([b.id, a.id])
    s().duplicate(); expect(s().nodes).toHaveLength(3)
    s().copy(); s().paste(); expect(s().nodes).toHaveLength(4)
    s().set({ sel: [a.id, b.id] }); s().groupSel(); expect(s().nodes).toHaveLength(3)
    s().ungroupSel(); expect(s().nodes).toHaveLength(4)
    s().removeSel(); expect(s().nodes).toHaveLength(2)
    while (s().past.length) s().undo()
    expect(s().nodes).toHaveLength(0)
  })
  it('шелек үстіңгі пішінді бояйды', () => {
    const a = rc(0, 0, 50, 50, null, { stroke: '#000000', sw: 4 }), e = createEditor([a])
    expect(e.getState().paint([25, 25], '#ff0000')?.id).toBe(a.id)
    expect(e.getState().nodes[0].fill).toBe('#ff0000')
    expect(e.getState().paint([300, 300], '#ff0000')).toBeNull()
  })
  it('сүйреу тарихқа бір рет жазылады', () => {
    const a = rc(0, 0, 50, 50, '#111111'), e = createEditor([a]), s = e.getState
    s().begin(); for (let i = 1; i < 9; i++) s().preview([{ ...a, x: i }]); s().end('move', a.id)
    expect(s().past).toHaveLength(1); s().undo(); expect(s().nodes[0].x).toBe(0)
  })
  it('көшірменің id-і бөлек', () => { const g = group([rc(0, 0, 9, 9, '#111')]); expect(clone(g).children![0].id).not.toBe(g.children![0].id) })
})
describe('пиксельдер', () => {
  it('тұйық аймақты бояйды, ашығынан ағады', () => {
    const ring = (x: number, y: number) => (x >= 10 && x <= 40 && y >= 10 && y <= 40) && !(x > 12 && x < 38 && y > 12 && y < 38)
    const r = flood(image(60, 60, ring), 25, 25)
    expect(r.ok).toBe(true)
    if (r.ok) { const xs = r.pts.map((p) => p[0]); expect(Math.min(...xs)).toBe(11); expect(Math.max(...xs)).toBe(39) }
    expect(flood(image(60, 60, (x, y) => ring(x, y) && y > 14), 25, 25)).toEqual({ ok: false, leak: true })
  })
  it('спрайттың бос шетін қияды', () => expect(alphaBox(image(50, 50, (x, y) => x > 9 && x < 20 && y > 4 && y < 8))).toEqual({ x: 10, y: 5, w: 10, h: 3 }))
  it('бағыттауыш сызық пен түстер', () => {
    expect(snapBox({ x: 203, y: 50, w: 20, h: 20 }, [rc(200, 300, 40, 40, null)]).dx).toBe(-3)
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21)
    expect(isWarm('#F2643A')).toBe(true); expect(isWarm('#3AA0F2')).toBe(false); expect(isOrange('#FF8A1F')).toBe(true)
  })
})
