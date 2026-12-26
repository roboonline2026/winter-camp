import { createStore } from 'zustand/vanilla'
import { bbox, clone, type DNode, eraseStroke, group, hitTest, nid, type Pt, recolor, ungroup } from './nodes'
import type { Guide } from './snap'

export type Tool = 'select' | 'pencil' | 'brush' | 'line' | 'circle' | 'ellipse' | 'rect' | 'triangle' | 'polygon' | 'fill' | 'eraser' | 'picker'
export type Log = { a: string; tool?: Tool; id?: string }
export type LayerMove = 'front' | 'back' | 'up' | 'down'

export interface EditorState {
  nodes: DNode[]
  sel: string[]
  tool: Tool
  fill: string
  stroke: string
  noFill: boolean
  noStroke: boolean
  sw: number
  brush: number
  zoom: number
  snap: boolean
  checker: boolean
  guides: Guide[]
  past: DNode[][]
  future: DNode[][]
  clip: DNode[]
  log: Log[]
  message: string | null
  set: (p: Partial<EditorState>) => void
  commit: (nodes: DNode[], a: string, id?: string) => void
  /** Сүйреу кезінде тарихқа жазбай жаңарту */
  preview: (nodes: DNode[]) => void
  begin: () => void
  end: (a: string, id?: string) => void
  add: (n: DNode, a?: string) => void
  undo: () => void
  redo: () => void
  removeSel: () => void
  duplicate: () => void
  copy: () => void
  paste: () => void
  groupSel: () => void
  ungroupSel: () => void
  layer: (m: LayerMove) => void
  erase: (pts: Pt[], r: number) => void
  paint: (p: Pt, color: string) => DNode | null
  recolorSel: (fill: string) => void
  load: (nodes: DNode[], past?: DNode[][]) => void
}
export type Editor = ReturnType<typeof createEditor>

export function createEditor(initial: DNode[] = [], past: DNode[][] = []) {
  let before: DNode[] | null = null
  return createStore<EditorState>()((set, get) => {
    const push = (nodes: DNode[], a: string, id?: string, extra: Partial<EditorState> = {}) => {
      const s = get()
      set({ nodes, past: [...s.past, s.nodes].slice(-80), future: [], log: [...s.log, { a, tool: s.tool, id }], message: null, ...extra })
    }
    const selected = () => get().nodes.filter((n) => get().sel.includes(n.id))
    return {
      nodes: initial, sel: [], tool: 'select', fill: '#3AA0F2', stroke: '#10205C', noFill: false, noStroke: false,
      sw: 6, brush: 22, zoom: 1, snap: true, checker: true, guides: [], past, future: [], clip: [], log: [], message: null,
      set: (p) => set(p.tool && p.tool !== get().tool ? { ...p, sel: p.tool === 'select' ? get().sel : [], message: null } : p),
      commit: push,
      preview: (nodes) => set({ nodes }),
      begin: () => { before = get().nodes },
      end: (a, id) => {
        const s = get()
        if (before && before !== s.nodes) set({ past: [...s.past, before].slice(-80), future: [], log: [...s.log, { a, tool: s.tool, id }] })
        before = null
        set({ guides: [] })
      },
      add: (n, a = 'draw') => push([...get().nodes, n], a, n.id),
      undo: () => { const s = get(), p = s.past[s.past.length - 1]; if (p) set({ nodes: p, past: s.past.slice(0, -1), future: [s.nodes, ...s.future], sel: [], log: [...s.log, { a: 'undo' }] }) },
      redo: () => { const s = get(), f = s.future[0]; if (f) set({ nodes: f, future: s.future.slice(1), past: [...s.past, s.nodes], sel: [], log: [...s.log, { a: 'redo' }] }) },
      removeSel: () => { const s = get(); if (s.sel.length) push(s.nodes.filter((n) => !s.sel.includes(n.id)), 'delete', s.sel[0], { sel: [] }) },
      duplicate: () => { const c = selected().map((n) => clone(n, 26, 26)); if (c.length) push([...get().nodes, ...c], 'duplicate', c[0].id, { sel: c.map((n) => n.id), tool: 'select' }) },
      copy: () => { const c = selected(); if (c.length) set({ clip: c, log: [...get().log, { a: 'copy' }] }) },
      paste: () => { const c = get().clip.map((n) => clone(n, 36, 36)); if (c.length) push([...get().nodes, ...c], 'paste', c[0].id, { sel: c.map((n) => n.id), tool: 'select' }) },
      groupSel: () => { const c = selected(); if (c.length > 1) { const g = group(c); push([...get().nodes.filter((n) => !get().sel.includes(n.id)), g], 'group', g.id, { sel: [g.id] }) } },
      ungroupSel: () => {
        const gs = selected().filter((n) => n.type === 'group'); if (!gs.length) return
        const ids: string[] = []
        push(get().nodes.flatMap((n) => { if (!gs.includes(n)) return [n]; const c = ungroup(n); ids.push(...c.map((k) => k.id)); return c }), 'ungroup', undefined, { sel: ids })
      },
      layer: (m) => {
        const s = get(), c = selected(); if (!c.length) return
        const rest = s.nodes.filter((n) => !s.sel.includes(n.id))
        let nodes: DNode[]
        if (m === 'front') nodes = [...rest, ...c]
        else if (m === 'back') nodes = [...c, ...rest]
        else {
          const i = s.nodes.indexOf(c[0]) + (m === 'up' ? 1 : -1)
          nodes = [...rest]; nodes.splice(Math.max(0, Math.min(rest.length, i)), 0, ...c)
        }
        push(nodes, 'layer', c[0].id)
      },
      erase: (pts, r) => push(eraseStroke(get().nodes, pts, r), 'erase'),
      paint: (p, color) => {
        const n = hitTest(get().nodes, p)
        if (!n) return null
        push(get().nodes.map((k) => (k.id === n.id ? recolor(k, color) : k)), 'fill', n.id)
        return n
      },
      recolorSel: (fill) => { const s = get(); if (s.sel.length) push(s.nodes.map((n) => (s.sel.includes(n.id) ? recolor(n, fill) : n)), 'fill', s.sel[0]) },
      load: (nodes, p = []) => set({ nodes, past: p, future: [], sel: [], log: [], message: null, guides: [], zoom: 1 }),
    }
  })
}
export { bbox, nid }
