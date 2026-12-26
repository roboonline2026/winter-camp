import { Fragment, type PointerEvent as RPE, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { ArrowDownToLine, ArrowUpToLine, Brush, Circle, ClipboardPaste, Copy, CopyPlus, Eraser, Grid2x2, Group, Magnet, Minus, MousePointer2, PaintBucket, Pencil, Pentagon, Pipette, RectangleHorizontal, Redo2, Trash2, Triangle, Undo2, Ungroup, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react'
import { palette } from '@/content/art'
import { sfx } from '@/engine/sfx'
import { bbox, type Box, CANVAS, center, type DNode, fromDrag, hitTest, isClosed, ln, nodeSvg, poly, type Pt, rotate, unionBox } from './nodes'
import { floodNode, simplify } from './raster'
import { openShapeMessage } from './rules'
import { snapBox } from './snap'
import type { DemoFrame, Where } from './demo'
import type { Editor, Tool } from './store'

const Oval = (p: { size?: number }) => <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="12" rx="10" ry="6" /></svg>
export const toolList: { id: Tool; name: string; tip: string; icon: LucideIcon | typeof Oval }[] = [
  { id: 'select', name: 'Таңдау', tip: 'Нысанды таңдап, жылжытады, өлшемін өзгертеді, айналдырады', icon: MousePointer2 },
  { id: 'pencil', name: 'Қарындаш', tip: 'Жіңішке еркін сызық', icon: Pencil },
  { id: 'brush', name: 'Қылқалам', tip: 'Жуан еркін сызық', icon: Brush },
  { id: 'line', name: 'Сызық', tip: 'Екі нүктені түзу қосады', icon: Minus },
  { id: 'circle', name: 'Дөңгелек', tip: 'Тең шеңбер', icon: Circle },
  { id: 'ellipse', name: 'Сопақ', tip: 'Созылған дөңгелек', icon: Oval },
  { id: 'rect', name: 'Төртбұрыш', tip: 'Тіктөртбұрыш', icon: RectangleHorizontal },
  { id: 'triangle', name: 'Үшбұрыш', tip: 'Үш бұрышты пішін', icon: Triangle },
  { id: 'polygon', name: 'Көпбұрыш', tip: 'Нүктелерді қосып, өз пішініңді жаса', icon: Pentagon },
  { id: 'fill', name: 'Шелек', tip: 'Тұйық пішінді бояйды', icon: PaintBucket },
  { id: 'eraser', name: 'Өшіргіш', tip: 'Артық жерді өшіреді', icon: Eraser },
  { id: 'picker', name: 'Тамызғы', tip: 'Суреттегі түсті көшіріп алады', icon: Pipette },
]
type Drag =
  | { m: 'free'; pts: Pt[] } | { m: 'shape'; a: Pt } | { m: 'line'; a: Pt } | { m: 'erase'; pts: Pt[] }
  | { m: 'move'; a: Pt; orig: DNode[]; ids: string[] } | { m: 'size'; n: DNode; sx: number; sy: number; anchor: Pt; ratio: boolean } | { m: 'rot'; n: DNode } | { m: 'box'; a: Pt; b: Pt }
const angle = (c: Pt, p: Pt) => (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI + 90
const dash = (n: DNode) => nodeSvg({ ...n, fill: null }).replace(/stroke-linecap="round"/g, 'stroke-linecap="round" stroke-dasharray="4 13"')

export interface BoardProps {
  editor: Editor
  /** Көрсетілетін батырмалардың тізімі; бос болса – бәрі */
  ui?: string[]
  guide?: DNode[]
  demo?: DemoFrame | null
  backdrop?: string
  /** Фон салғанда: сахнаға шықпайтын жоғарғы және төменгі жолақты күңгірттеу */
  stage?: boolean
  highlight?: string | null
  className?: string
}
export function DrawBoard({ editor, ui, guide, demo, backdrop, stage, highlight, className = '' }: BoardProps) {
  const s = useStore(editor)
  const root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [draft, setDraft] = useState<DNode | null>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [pts, setPts] = useState<Pt[]>([])
  const [hover, setHover] = useState<Pt | null>(null)
  const locked = !!demo
  const show = (id: string) => !ui?.length || ui.includes(id)
  const at = useCallback((e: { clientX: number; clientY: number }): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse()
    return [e.clientX * m.a + e.clientY * m.c + m.e, e.clientX * m.b + e.clientY * m.d + m.f]
  }, [])
  const sel = s.nodes.filter((n) => s.sel.includes(n.id))
  const one = sel.length === 1 ? sel[0] : null
  const outline = { stroke: s.noStroke ? null : s.stroke, sw: s.noStroke ? 0 : s.sw }
  const inside = s.noFill ? null : s.fill

  // Жалғыз құралы бар жаттығуда бала бірден бастай алуы үшін құралды өзі таңдайды, бірақ бастапқыда «Таңдау» тұрады
  useEffect(() => { setPts([]) }, [s.tool])

  const act = useMemo(() => ({
    undo: () => { setPts([]); editor.getState().undo() }, redo: () => editor.getState().redo(),
  }), [editor])
  useEffect(() => {
    if (locked) return
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest?.('input,textarea,select,[role=dialog]')) return
      const st = editor.getState(), mod = e.metaKey || e.ctrlKey, key = e.code
      const stop = () => e.preventDefault()
      if (mod && key === 'KeyZ') { stop(); e.shiftKey ? act.redo() : act.undo() }
      else if (mod && key === 'KeyY') { stop(); act.redo() }
      else if (mod && key === 'KeyC') st.copy()
      else if (mod && key === 'KeyV') { stop(); st.paste() }
      else if (mod && key === 'KeyD') { stop(); st.duplicate() }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && st.sel.length) { stop(); st.removeSel() }
      else if (e.key === 'Escape') { setPts([]); st.set({ sel: [] }) }
      else if (e.key.startsWith('Arrow') && st.sel.length && (e.target as HTMLElement).closest?.('[data-canvas]')) {
        stop(); const d = e.shiftKey ? 20 : 4
        const [dx, dy] = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key] ?? [0, 0]
        st.commit(st.nodes.map((n) => (st.sel.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n)), 'move')
      }
    }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [editor, locked, act])

  const down = async (e: RPE<SVGSVGElement>) => {
    if (locked || e.button > 0 || drag.current) return
    const p = at(e), st = editor.getState()
    svg.current!.focus({ preventScroll: true })
    try { svg.current!.setPointerCapture(e.pointerId) } catch { /* тест ортасында болмауы мүмкін */ }
    st.set({ message: null })
    const slop = 22 / Math.max(0.6, st.zoom)
    switch (st.tool) {
      case 'pencil': case 'brush': drag.current = { m: 'free', pts: [p] }; break
      case 'eraser': drag.current = { m: 'erase', pts: [p] }; break
      case 'line': drag.current = { m: 'line', a: p }; break
      case 'circle': case 'ellipse': case 'rect': case 'triangle': drag.current = { m: 'shape', a: p }; break
      case 'polygon':
        if (pts.length >= 3 && Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < slop) { st.add(poly(pts, inside, outline)); setPts([]); sfx('place') }
        else setPts([...pts, p])
        break
      case 'picker': {
        const n = hitTest(st.nodes, p), c = n && (n.fill ?? n.stroke ?? n.children?.find((k) => k.fill)?.fill)
        if (c) { st.set({ fill: c, noFill: false, message: 'Түс алынды! Енді онымен бояй аласың.' }); sfx('tap') } else st.set({ message: 'Бұл жерде түс жоқ. Боялған жерді бас.' })
        break
      }
      case 'fill': {
        if (st.paint(p, st.fill)) { sfx('place'); break }
        const r = await floodNode(st.nodes, p, st.fill)
        if (r === 'leak') { st.set({ message: st.nodes.length ? openShapeMessage : 'Алдымен тұйық пішін сал, кейін ішін боя.' }); sfx('retry') }
        else if (r) { st.commit([r, ...editor.getState().nodes], 'fill', r.id); sfx('place') }
        break
      }
      case 'select': {
        if (one) {
          const c = center(one), hs = 20 / Math.max(0.6, st.zoom)
          const rp = rotate([c[0], one.y - 34], c, one.rot)
          if (Math.hypot(p[0] - rp[0], p[1] - rp[1]) < hs) { drag.current = { m: 'rot', n: one }; st.begin(); return }
          for (const sx of [0, 1]) for (const sy of [0, 1]) {
            const h = rotate([one.x + sx * one.w, one.y + sy * one.h], c, one.rot)
            if (Math.hypot(p[0] - h[0], p[1] - h[1]) < hs) {
              drag.current = { m: 'size', n: one, sx, sy, anchor: rotate([one.x + (1 - sx) * one.w, one.y + (1 - sy) * one.h], c, one.rot), ratio: one.type === 'group' || e.shiftKey }
              st.begin(); return
            }
          }
        }
        const n = hitTest(st.nodes, p)
        if (n) {
          const ids = e.shiftKey ? (st.sel.includes(n.id) ? st.sel.filter((i) => i !== n.id) : [...st.sel, n.id]) : st.sel.includes(n.id) ? st.sel : [n.id]
          st.set({ sel: ids }); st.begin()
          drag.current = { m: 'move', a: p, orig: st.nodes, ids }
        } else { if (!e.shiftKey) st.set({ sel: [] }); drag.current = { m: 'box', a: p, b: p } }
      }
    }
  }
  const lastDraft = useRef<DNode | null>(null), showDraft = (n: DNode | null) => { lastDraft.current = n; setDraft(n) }
  const moveTo = (e: RPE<SVGSVGElement>) => {
    const d = drag.current, p = at(e), st = editor.getState()
    if (st.tool === 'eraser' || st.tool === 'brush' || pts.length) setHover(p)
    if (!d) return
    if (d.m === 'free' || d.m === 'erase') {
      const l = d.pts[d.pts.length - 1]
      if (Math.hypot(p[0] - l[0], p[1] - l[1]) < 3) return
      d.pts.push(p)
      showDraft(ln(d.pts, d.m === 'erase' ? '#B9C7E8' : st.tool === 'brush' ? st.fill : st.stroke, d.m === 'erase' || st.tool === 'brush' ? st.brush : st.sw, { id: 'draft' }))
    } else if (d.m === 'line') {
      const dx = p[0] - d.a[0], dy = p[1] - d.a[1]
      const q: Pt = e.shiftKey ? (Math.abs(dx) > Math.abs(dy) ? [p[0], d.a[1]] : [d.a[0], p[1]]) : p
      showDraft(ln([d.a, q], st.stroke, Math.max(4, st.sw), { id: 'draft' }))
    } else if (d.m === 'shape') {
      const t = st.tool === 'circle' ? 'ellipse' : (st.tool as 'rect' | 'triangle' | 'ellipse')
      showDraft(fromDrag(t, d.a, p, st.tool === 'circle' || e.shiftKey, { ...outline, fill: inside, id: 'draft' }))
    } else if (d.m === 'move') {
      let dx = p[0] - d.a[0], dy = p[1] - d.a[1]
      const mine = d.orig.filter((n) => d.ids.includes(n.id)); if (!mine.length) return
      if (st.snap) {
        const u = unionBox(mine), r = snapBox({ ...u, x: u.x + dx, y: u.y + dy }, d.orig.filter((n) => !d.ids.includes(n.id)))
        dx += r.dx; dy += r.dy; st.set({ guides: r.guides })
      }
      st.preview(d.orig.map((n) => (d.ids.includes(n.id) ? { ...n, x: n.x + dx, y: n.y + dy } : n)))
    } else if (d.m === 'size') {
      const v = rotate([p[0] - d.anchor[0], p[1] - d.anchor[1]], [0, 0], -d.n.rot)
      let w = Math.max(12, v[0] * (d.sx ? 1 : -1)), h = Math.max(12, v[1] * (d.sy ? 1 : -1))
      if (d.ratio || e.shiftKey) { const k = Math.max(w / d.n.w, h / d.n.h); w = d.n.w * k; h = d.n.h * k }
      const o = rotate([((d.sx ? 1 : -1) * w) / 2, ((d.sy ? 1 : -1) * h) / 2], [0, 0], d.n.rot)
      st.preview(st.nodes.map((n) => (n.id === d.n.id ? { ...d.n, w, h, x: d.anchor[0] + o[0] - w / 2, y: d.anchor[1] + o[1] - h / 2 } : n)))
    } else if (d.m === 'rot') {
      let r = angle(center(d.n), p); const q = Math.round(r / 45) * 45
      if (Math.abs(r - q) < 5) r = q
      st.preview(st.nodes.map((n) => (n.id === d.n.id ? { ...n, rot: ((r % 360) + 360) % 360 } : n)))
    } else { d.b = p; setBox({ x: Math.min(d.a[0], p[0]), y: Math.min(d.a[1], p[1]), w: Math.abs(p[0] - d.a[0]), h: Math.abs(p[1] - d.a[1]) }) }
  }
  const up = (e: RPE<SVGSVGElement>) => {
    // Тез сүйрегенде соңғы нүкте әлі экранға шықпай қалады, сондықтан пішінді осы жерде аяқтаймыз
    if (e.type === 'pointerup' && (drag.current?.m === 'shape' || drag.current?.m === 'line')) moveTo(e)
    const draft = lastDraft.current
    const d = drag.current, st = editor.getState(); drag.current = null
    if (!d) return
    if (d.m === 'free') {
      const p = d.pts.length === 1 ? [d.pts[0], [d.pts[0][0] + 0.5, d.pts[0][1] + 0.5] as Pt] : simplify(d.pts, 0.8)
      const n = ln(p, st.tool === 'brush' ? st.fill : st.stroke, st.tool === 'brush' ? st.brush : st.sw)
      st.add({ ...n, type: 'path' }); sfx('place')
    } else if (d.m === 'erase') { st.erase(d.pts.length === 1 ? [d.pts[0], [d.pts[0][0] + 0.5, d.pts[0][1]]] : simplify(d.pts, 0.8), st.brush / 2 + 2) }
    else if (d.m === 'line' || d.m === 'shape') {
      if (draft && Math.max(draft.w, draft.h) > 8) { st.add({ ...draft, id: `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }); sfx('place') }
      else st.set({ message: 'Бір бассаң, пішін шықпайды. Басып тұрып, қиғаш сүйре.' })
    } else if (d.m === 'move') st.end('move', d.ids[0])
    else if (d.m === 'size') st.end('resize', d.n.id)
    else if (d.m === 'rot') st.end('rotate', d.n.id)
    else {
      const b = { x: Math.min(d.a[0], d.b[0]), y: Math.min(d.a[1], d.b[1]), w: Math.abs(d.a[0] - d.b[0]), h: Math.abs(d.a[1] - d.b[1]) }
      if (b.w > 8 && b.h > 8) st.set({ sel: st.nodes.filter((n) => { const k = bbox(n), c = center(n); return c[0] > b.x && c[1] > b.y && c[0] < b.x + b.w && c[1] < b.y + b.h && k.w < b.w * 1.3 }).map((n) => n.id) })
      setBox(null)
    }
    showDraft(null)
  }

  const nodes = demo ? demo.nodes : s.nodes
  const tool = ({ id, name, icon: I, on, off, run }: { id: string; name: string; icon: LucideIcon | typeof Oval; on?: boolean; off?: boolean; run: () => void }) => {
    if (!show(id)) return null
    const lit = highlight === id || demo?.target === id
    return <button type="button" data-tour={id} title={name} aria-label={name} aria-pressed={on} disabled={off || locked} onClick={() => { run(); sfx('tap') }}
      className={`flex min-w-[60px] flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 py-1.5 text-[12px] font-bold leading-tight transition-colors disabled:cursor-default ${off ? 'opacity-35' : ''} ${on ? 'bg-royal text-white' : 'text-navy hover:bg-ice'} ${lit ? 'tour-on' : ''}`}><I size={22} /><span>{name}</span></button>
  }
  const usesBrush = s.tool === 'brush' || s.tool === 'eraser'
  const size = usesBrush ? s.brush : s.sw
  const handles = s.tool === 'select' && !locked ? one : null
  const k = 1 / Math.max(0.7, s.zoom)

  return <div ref={root} className={`relative grid min-h-0 grid-cols-1 items-start gap-3 lg:grid-cols-[auto_minmax(0,1fr)_auto] ${className}`}>
    <div className={`order-2 flex-wrap content-start justify-center gap-0.5 rounded-card bg-white p-1.5 lg:order-1 lg:w-[164px] ${!ui?.length ? 'flex lg:grid lg:grid-cols-2' : ui.some((u) => u.startsWith('tool-')) ? 'flex' : 'invisible hidden lg:flex'}`} role="toolbar" aria-label="Сурет құралдары">
      {toolList.map((t) => <Fragment key={t.id}>{tool({ id: `tool-${t.id}`, name: t.name, icon: t.icon, on: s.tool === t.id && !locked, run: () => s.set({ tool: t.id }) })}</Fragment>)}
    </div>
    <div className="order-1 flex min-h-0 min-w-0 flex-col items-center gap-2 lg:order-2">
      <div className="flex max-w-full overflow-x-auto sm:flex-wrap sm:justify-center gap-0.5 rounded-card bg-white p-1" role="toolbar" aria-label="Әрекеттер">
        {tool({ id: 'undo', name: 'Қайтару', icon: Undo2, off: !s.past.length, run: act.undo })}
        {tool({ id: 'redo', name: 'Алға', icon: Redo2, off: !s.future.length, run: act.redo })}
        {tool({ id: 'duplicate', name: 'Көшірме', icon: CopyPlus, off: !sel.length, run: s.duplicate })}
        {tool({ id: 'copy', name: 'Есте сақтау', icon: Copy, off: !sel.length, run: s.copy })}
        {tool({ id: 'paste', name: 'Қою', icon: ClipboardPaste, off: !s.clip.length, run: s.paste })}
        {tool({ id: 'front', name: ui?.length ? 'Алдыңғы қабат' : 'Алға шығару', icon: ArrowUpToLine, off: !sel.length, run: () => s.layer('front') })}
        {tool({ id: 'back', name: 'Артқы қабат', icon: ArrowDownToLine, off: !sel.length, run: () => s.layer('back') })}
        {tool({ id: 'group', name: 'Топтау', icon: Group, off: sel.length < 2, run: s.groupSel })}
        {tool({ id: 'ungroup', name: 'Тарату', icon: Ungroup, off: !sel.some((n) => n.type === 'group'), run: s.ungroupSel })}
        {tool({ id: 'delete', name: 'Жою', icon: Trash2, off: !sel.length, run: s.removeSel })}
      </div>
      <div className="w-full min-w-0 max-w-[min(100%,calc(100dvh-var(--board-chrome,250px)))] min-[0px]:min-w-[min(100%,300px)] overflow-auto rounded-card shadow-[0_0_0_2px_#d5dff5]" style={{ background: backdrop }}>
        <svg ref={svg} viewBox={`0 0 ${CANVAS} ${CANVAS}`} tabIndex={0} data-canvas data-testid="canvas" role="application" aria-label="Сурет алаңы"
          className={`block ${backdrop ? '' : s.checker ? 'checker' : 'bg-white'} ${locked ? '' : s.tool === 'select' ? 'cursor-default' : 'cursor-crosshair'} select-none outline-none`}
          style={{ width: `${s.zoom * 100}%`, touchAction: s.zoom > 1 && s.tool === 'select' && !sel.length ? 'pan-x pan-y' : 'none' }}
          onPointerDown={down} onPointerMove={moveTo} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => setHover(null)}>
          {nodes.map((n) => <g key={n.id} dangerouslySetInnerHTML={{ __html: nodeSvg(n, 'c') }} />)}
          {stage && <g pointerEvents="none"><path d="M0 0H600V75H0zM0 525H600V600H0z" fill="#10205C" opacity=".55" /><path d="M0 75H600M0 525H600" stroke="#FFC93C" strokeWidth="4" strokeDasharray="14 10" /><text x="300" y="46" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff">Бұл жолақ сахнада көрінбейді</text></g>}
          {guide?.map((n) => <g key={n.id} pointerEvents="none" dangerouslySetInnerHTML={{ __html: dash(n) }} />)}
          {draft && !demo && <g opacity={s.tool === 'eraser' ? 0.7 : 1} dangerouslySetInnerHTML={{ __html: nodeSvg(draft, 'd') }} />}
          {pts.length > 0 && <g><polyline points={[...pts, hover ?? pts[pts.length - 1]].map((p) => p.join(',')).join(' ')} fill="none" stroke="#1F41BC" strokeWidth={4 * k} strokeDasharray="8 8" />
            {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={(i ? 7 : 13) * k} fill={i ? '#fff' : '#FFC93C'} stroke="#1F41BC" strokeWidth={3 * k} />)}</g>}
          {!locked && s.guides.map((g, i) => g.axis === 'x' ? <line key={i} x1={g.at} x2={g.at} y1="0" y2={CANVAS} stroke="#E8483F" strokeWidth={2 * k} strokeDasharray="7 6" /> : <line key={i} y1={g.at} y2={g.at} x1="0" x2={CANVAS} stroke="#E8483F" strokeWidth={2 * k} strokeDasharray="7 6" />)}
          {!locked && s.tool === 'select' && sel.length > 1 && sel.map((n) => { const b = bbox(n); return <rect key={n.id} x={b.x - 4} y={b.y - 4} width={b.w + 8} height={b.h + 8} fill="none" stroke="#1F41BC" strokeWidth={3 * k} strokeDasharray="8 6" /> })}
          {handles && <g transform={`rotate(${handles.rot} ${handles.x + handles.w / 2} ${handles.y + handles.h / 2})`} stroke="#1F41BC" strokeWidth={3 * k} fill="none">
            <rect x={handles.x} y={handles.y} width={handles.w} height={handles.h} /><line x1={handles.x + handles.w / 2} x2={handles.x + handles.w / 2} y1={handles.y} y2={handles.y - 34} />
            <circle cx={handles.x + handles.w / 2} cy={handles.y - 34} r={11 * k} fill="#FFC93C" />
            {[0, 1].flatMap((a) => [0, 1].map((b) => <circle key={`${a}${b}`} cx={handles.x + a * handles.w} cy={handles.y + b * handles.h} r={10 * k} fill="#fff" />))}
          </g>}
          {box && <rect {...{ x: box.x, y: box.y, width: box.w, height: box.h }} fill="#1F41BC" fillOpacity=".1" stroke="#1F41BC" strokeWidth={2 * k} strokeDasharray="6 5" />}
          {hover && !locked && usesBrush && <circle cx={hover[0]} cy={hover[1]} r={s.brush / 2} fill="none" stroke="#10205C" strokeWidth={1.5 * k} pointerEvents="none" />}
        </svg>
      </div>
      {s.message && !locked && <p role="status" className="max-w-md rounded-2xl bg-warn-soft px-4 py-2 text-center font-bold text-warn">{s.message}</p>}
      {s.tool === 'polygon' && !locked && <p className="text-sm font-bold text-mute">{pts.length < 3 ? 'Бұрыштарды бір-бірлеп бас.' : 'Жабу үшін сары нүктені бас.'}</p>}
    </div>
    <div className={`order-3 flex-col gap-3 rounded-card bg-white p-3 lg:w-[196px] ${show('colors') || show('size') ? 'flex' : 'invisible hidden lg:flex'}`}>
      {show('colors') && <ColorPanel editor={editor} target={demo?.target ?? null} locked={locked} simple={!!ui?.length} />}
      {show('size') && <label data-tour="size" className={`block rounded-xl p-1 ${highlight === 'size' || demo?.target === 'size' ? 'tour-on' : ''}`}><span className="flex justify-between text-sm font-bold">Жуандық <b className="tabular-nums">{size}</b></span>
        <input type="range" min={2} max={usesBrush ? 80 : 30} value={size} disabled={locked} onChange={(e) => s.set(usesBrush ? { brush: +e.target.value } : { sw: +e.target.value })} className="h-8 w-full accent-royal" /></label>}
      {!ui?.length && <div className="flex flex-wrap gap-1">
        <button className="icon-btn" onClick={() => s.set({ zoom: Math.max(1, s.zoom - 0.5) })} disabled={s.zoom <= 1} aria-label="Кішірейту" title="Кішірейту"><ZoomOut size={21} /></button>
        <button className="icon-btn" onClick={() => s.set({ zoom: Math.min(4, s.zoom + 0.5) })} disabled={s.zoom >= 4} aria-label="Үлкейту" title="Үлкейту"><ZoomIn size={21} /></button>
        <button className={`icon-btn ${s.checker ? 'bg-ice' : ''}`} aria-pressed={s.checker} onClick={() => s.set({ checker: !s.checker })} aria-label="Мөлдір жерді торлап көрсету" title="Мөлдір жерді торлап көрсету"><Grid2x2 size={21} /></button>
        <button className={`icon-btn ${s.snap ? 'bg-ice' : ''}`} aria-pressed={s.snap} onClick={() => s.set({ snap: !s.snap })} aria-label="Түзулеуіш сызықтар" title="Түзулеуіш сызықтар"><Magnet size={21} /></button>
      </div>}
    </div>
    {demo && <Ghost frame={demo} root={root} svg={svg} />}
  </div>
}

function ColorPanel({ editor, target, locked, simple }: { editor: Editor; target: string | null; locked: boolean; simple: boolean }) {
  const s = useStore(editor)
  const [tab, setTab] = useState<'fill' | 'stroke'>('fill')
  const line = s.tool === 'pencil' || s.tool === 'line'
  const t = line ? 'stroke' : tab, cur = t === 'fill' ? s.fill : s.stroke, none = t === 'fill' ? s.noFill : s.noStroke
  const pick = (c: string) => {
    s.set(t === 'fill' ? { fill: c, noFill: false } : { stroke: c, noStroke: false }); sfx('tap')
    if (t === 'fill' && s.tool === 'select' && s.sel.length) s.recolorSel(c)
  }
  return <div data-tour="colors">
    {!simple && !line && <div className="mb-2 grid grid-cols-2 gap-1 rounded-2xl bg-ice p-1" role="tablist">{(['fill', 'stroke'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-bold ${tab === k ? 'bg-white shadow-sm' : 'text-mute'}`}>
      <i className="h-4 w-4 rounded-full border-2" style={k === 'fill' ? { background: s.noFill ? 'transparent' : s.fill, borderColor: '#b9c7e8' } : { borderColor: s.noStroke ? '#b9c7e8' : s.stroke }} />{k === 'fill' ? 'Іші' : 'Жиегі'}</button>)}</div>}
    <div className="flex flex-wrap gap-1.5 lg:grid lg:grid-cols-5">
      {palette.map((c) => <button key={c} data-tour={`color-${c}`} disabled={locked} aria-label={`Түс ${c}`} aria-pressed={cur === c && !none} onClick={() => pick(c)} style={{ background: c }}
        className={`h-9 w-9 rounded-full border-2 lg:h-8 lg:w-8 ${c === '#FFFFFF' ? 'border-[#b9c7e8]' : 'border-transparent'} ${cur === c && !none ? 'ring-[3px] ring-royal ring-offset-2' : ''} ${target === `color-${c}` ? 'tour-on !rounded-full' : ''}`} />)}
      {!simple && <button aria-label="Түссіз" title="Түссіз" aria-pressed={none} onClick={() => s.set(t === 'fill' ? { noFill: !s.noFill } : { noStroke: !s.noStroke })} className={`relative h-9 w-9 overflow-hidden rounded-full border-2 border-[#b9c7e8] bg-white lg:h-8 lg:w-8 ${none ? 'ring-[3px] ring-royal ring-offset-2' : ''}`}><i className="absolute left-1/2 top-[-4px] h-12 w-[3px] rotate-45 bg-[#e8483f]" /></button>}
    </div>
    {!simple && <label className="mt-2 flex items-center gap-2 text-sm font-bold">Өз түсім<input type="color" value={cur} onChange={(e) => pick(e.target.value.toUpperCase())} className="h-9 w-full cursor-pointer rounded-lg" /></label>}
  </div>
}

function Ghost({ frame, root, svg }: { frame: DemoFrame; root: RefObject<HTMLDivElement | null>; svg: RefObject<SVGSVGElement | null> }) {
  const [, tick] = useState(0)
  useEffect(() => { tick(1) }, [])
  const r = root.current?.getBoundingClientRect(), c = svg.current?.getBoundingClientRect()
  if (!r || !c) return null
  const pos = (w: Where): Pt => {
    if (w.kind === 'canvas') return [c.left - r.left + (w.p[0] / CANVAS) * c.width, c.top - r.top + (w.p[1] / CANVAS) * c.height]
    const b = root.current!.querySelector(`[data-tour="${w.target}"]`)?.getBoundingClientRect()
    return b ? [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2] : [r.width / 2, r.height / 2]
  }
  const a = pos(frame.from), b = pos(frame.to)
  return <div className="pointer-events-none absolute left-0 top-0 z-20" style={{ transform: `translate(${a[0] + (b[0] - a[0]) * frame.k}px, ${a[1] + (b[1] - a[1]) * frame.k}px)` }} aria-hidden>
    {frame.press && <span className="absolute -left-6 -top-6 h-12 w-12 rounded-full bg-lamp/50 ring-4 ring-lamp" />}
    <svg width="46" height="52" viewBox="0 0 46 52" className="absolute -left-1 -top-1 drop-shadow-lg"><path d="M4 3v36l10-8 7 16 8-4-7-15h13z" fill="#fff" stroke="#10205C" strokeWidth="3.4" strokeLinejoin="round" /></svg>
  </div>
}
export { isClosed }
