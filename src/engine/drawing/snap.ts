import { bbox, type Box, CANVAS, type DNode } from './nodes'
export interface Guide { axis: 'x' | 'y'; at: number }

/** Жылжытып жатқан қорапты басқа нысандардың шеті мен ортасына жабыстырады. */
export function snapBox(box: Box, others: DNode[], tol = 7): { dx: number; dy: number; guides: Guide[] } {
  const lines = (a: 'x' | 'y') => [CANVAS / 2, ...others.flatMap((n) => {
    const b = bbox(n), s = b[a], l = a === 'x' ? b.w : b.h
    return [s, s + l / 2, s + l]
  })]
  const best = (a: 'x' | 'y') => {
    const s = box[a], l = a === 'x' ? box.w : box.h
    let d = tol + 1, at = 0
    for (const g of lines(a)) for (const e of [s, s + l / 2, s + l]) if (Math.abs(g - e) < Math.abs(d)) { d = g - e; at = g }
    return Math.abs(d) <= tol ? { d, at } : null
  }
  const x = best('x'), y = best('y')
  return { dx: x?.d ?? 0, dy: y?.d ?? 0, guides: [...(x ? [{ axis: 'x' as const, at: x.at }] : []), ...(y ? [{ axis: 'y' as const, at: y.at }] : [])] }
}
