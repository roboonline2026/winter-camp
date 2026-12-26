import type { Block, BlockType } from './types'

let n = 0
export const uid = () => `b${Date.now().toString(36)}${(n++).toString(36)}`

export const makeBlock = (type: BlockType, times = 3): Block =>
  type === 'repeat' ? { id: uid(), type, times, body: [] } : { id: uid(), type }

/** Қысқа жазба: "F3 R 4(F L)" → блоктар */
export function parse(src: string): Block[] {
  const tokens = src.match(/\d+\(|\)|[FLR]\d*/g) ?? []
  const root: Block[] = []
  const stack: Block[][] = [root]
  for (const t of tokens) {
    const top = stack[stack.length - 1]
    if (t === ')') { stack.pop(); continue }
    if (t.endsWith('(')) {
      const b = { id: uid(), type: 'repeat' as const, times: parseInt(t), body: [] as Block[] }
      top.push(b); stack.push(b.body); continue
    }
    const type = t[0] === 'F' ? 'forward' : t[0] === 'L' ? 'left' : 'right'
    for (let i = 0; i < (parseInt(t.slice(1)) || 1); i++) top.push({ id: uid(), type })
  }
  return root
}

export const countBlocks = (p: Block[]): number =>
  p.reduce((s, b) => s + 1 + (b.type === 'repeat' ? countBlocks(b.body) : 0), 0)
export const hasType = (p: Block[], t: BlockType): boolean =>
  p.some((b) => b.type === t || (b.type === 'repeat' && hasType(b.body, t)))
export function find(p: Block[], id: string): Block | null {
  for (const b of p) {
    if (b.id === id) return b
    if (b.type === 'repeat') { const f = find(b.body, id); if (f) return f }
  }
  return null
}
export const contains = (b: Block, id: string): boolean =>
  b.id === id || (b.type === 'repeat' && b.body.some((c) => contains(c, id)))

export function remove(p: Block[], id: string): Block[] {
  return p.filter((b) => b.id !== id).map((b) => (b.type === 'repeat' ? { ...b, body: remove(b.body, id) } : b))
}
export interface Slot { parent: string | null; index: number }

export function insert(p: Block[], slot: Slot, block: Block): Block[] {
  if (slot.parent === null) {
    const c = [...p]; c.splice(Math.min(slot.index, c.length), 0, block); return c
  }
  return p.map((b) => {
    if (b.type !== 'repeat') return b
    if (b.id === slot.parent) {
      const body = [...b.body]; body.splice(Math.min(slot.index, body.length), 0, block)
      return { ...b, body }
    }
    return { ...b, body: insert(b.body, slot, block) }
  })
}
export function locate(p: Block[], id: string, parent: string | null = null): Slot | null {
  for (let i = 0; i < p.length; i++) {
    const b = p[i]
    if (b.id === id) return { parent, index: i }
    if (b.type === 'repeat') { const r = locate(b.body, id, b.id); if (r) return r }
  }
  return null
}
/** Блокты басқа орынға жылжыту. Циклды өз ішіне салуға болмайды. */
export function move(p: Block[], id: string, slot: Slot): Block[] {
  const b = find(p, id), from = locate(p, id)
  if (!b || !from) return p
  if (slot.parent && contains(b, slot.parent)) return p
  const index = from.parent === slot.parent && from.index < slot.index ? slot.index - 1 : slot.index
  return insert(remove(p, id), { parent: slot.parent, index }, b)
}
export const MAX_TIMES = 12
export function setTimes(p: Block[], id: string, times: number): Block[] {
  const t = Math.max(1, Math.min(MAX_TIMES, Math.round(times) || 1))
  return p.map((b) => b.type !== 'repeat' ? b : b.id === id ? { ...b, times: t } : { ...b, body: setTimes(b.body, id, t) })
}
export const flatten = (p: Block[]): Block[] => p.flatMap((b) => b.type === 'repeat' ? [b, ...flatten(b.body)] : [b])
