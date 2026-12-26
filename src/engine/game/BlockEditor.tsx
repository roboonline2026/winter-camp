import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { Copy, Dices, Trash2, Undo2, X } from 'lucide-react'
import { sfx } from '@/engine/sfx'
import { cats, type Cat, cloneBlock, cloneScript, defs, dirNames, edgeNames, findBlock, hats, insertBlock, isInside, keyNames, locate, makeBlock, makeScript, moveBlock, type Part, patchBlock, removeBlock, type Slot, soundNames, varNames } from './blocks'
import type { BlockT, Cond, GBlock, GSprite, HatT, Num, Script } from './types'
import { tone } from './tones'

interface Props {
  scripts: Script[]; onChange: (s: Script[]) => void
  palette: BlockT[]; hatList: HatT[]
  sprites: Pick<GSprite, 'id' | 'name'>[]; self: string; levels?: number
  running?: string[]; locked?: boolean; volume?: number
  /** Меңзер көрсетілімі: палитрадағы осы блок жарықтанады */
  glow?: string | null
}
interface Drag { kind: 'new' | 'block' | 'script'; key: string; x: number; y: number; slot: Slot | null; trash: boolean }

/* ── Өрістер ── */
const box = 'h-9 rounded-xl bg-white px-1.5 text-[15px] font-extrabold text-navy outline-none focus:ring-4 focus:ring-gem'
function NumField({ v, onChange, label, off }: { v: Num | undefined; onChange: (n: Num) => void; label: string; off?: boolean }) {
  const rnd = Array.isArray(v)
  const One = (x: number, set: (n: number) => void, l: string) => <Digits key={l} v={x} set={set} label={l} off={off} />
  return <span className="inline-flex items-center gap-1">{rnd ? <>{One(v[0], (a) => onChange([a, v[1]]), `${label}, ең азы`)}<span>…</span>{One(v[1], (b) => onChange([v[0], b]), `${label}, ең көбі`)}</> : One(v ?? 0, onChange, label)}
    <button type="button" disabled={off} aria-pressed={rnd} title={rnd ? 'Тұрақты сан' : 'Кездейсоқ сан'} aria-label={rnd ? `${label}: тұрақты сан қылу` : `${label}: кездейсоқ сан қылу`} onClick={() => onChange(rnd ? v[1] : [-Math.max(10, Math.abs(v ?? 0) || 200), Math.max(10, Math.abs(v ?? 0) || 200)])} className={`grid h-9 w-8 place-items-center rounded-xl ${rnd ? 'bg-lamp text-navy' : 'bg-white/20'}`}><Dices size={17} /></button></span>
}
function Digits({ v, set, label, off }: { v: number; set: (n: number) => void; label: string; off?: boolean }) {
  const [s, setS] = useState(`${v}`)
  useEffect(() => { if (Number(s.replace(',', '.')) !== v) setS(`${v}`) }, [v]) // eslint-disable-line
  return <input aria-label={label} disabled={off} inputMode="text" value={s} onFocus={(e) => e.target.select()} onBlur={() => setS(`${v}`)} onChange={(e) => { const t = e.target.value.replace(/[−–]/g, '-').replace(/[^\d.,-]/g, '').slice(0, 5); setS(t); const n = Number(t.replace(',', '.')); if (t && t !== '-' && !Number.isNaN(n)) set(Math.max(-999, Math.min(999, n))) }} className={`${box} text-center`} style={{ width: `${Math.max(2, s.length) + 1.6}ch` }} />
}
const Pick = ({ v, list, onChange, label, off }: { v: string; list: Record<string, string>; onChange: (v: string) => void; label: string; off?: boolean }) => <select aria-label={label} disabled={off} className={`${box} max-w-40`} value={v} onChange={(e) => onChange(e.target.value)}>{!list[v] && <option value={v}>?</option>}{Object.entries(list).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
const condKinds = { touch: 'тию', key: 'перне', var: 'сан', edge: 'шет' }
function CondField({ c, onChange, others, off }: { c: Cond; onChange: (c: Cond) => void; others: Record<string, string>; off?: boolean }) {
  const make = (t: string): Cond => t === 'touch' ? { t: 'touch', id: Object.keys(others)[0] ?? '' } : t === 'key' ? { t: 'key', key: 'ArrowRight' } : t === 'var' ? { t: 'var', v: 'score', op: '>', n: 9 } : { t: 'edge', e: 'any' }
  return <span className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-black/15 p-1"><Pick off={off} label="Шарт түрі" v={c.t} list={condKinds} onChange={(t) => onChange(make(t))} />
    {c.t === 'touch' && <><Pick off={off} label="Кім тиеді" v={c.id} list={others} onChange={(id) => onChange({ ...c, id })} />тиіп тұрған</>}
    {c.t === 'key' && <><Pick off={off} label="Перне" v={c.key} list={keyNames} onChange={(key) => onChange({ ...c, key })} />басулы</>}
    {c.t === 'edge' && <><Pick off={off} label="Қай шет" v={c.e} list={edgeNames} onChange={(e) => onChange({ ...c, e: e as never })} />шетке жеткен</>}
    {c.t === 'var' && <><Pick off={off} label="Айнымалы" v={c.v} list={varNames} onChange={(v) => onChange({ ...c, v: v as never })} /><Pick off={off} label="Салыстыру" v={c.op} list={{ '>': '>', '<': '<', '=': '=' }} onChange={(op) => onChange({ ...c, op: op as never })} /><Digits off={off} label="Салыстыратын сан" v={c.n} set={(n) => onChange({ ...c, n })} /></>}</span>
}

/** Оқиғалы блоктар редакторы: басу, сүйреу және пернетақта – үшеуі де істейді */
export function BlockEditor({ scripts, onChange, palette, hatList, sprites, self, levels = 1, running = [], locked, volume = 0.8, glow }: Props) {
  const [sel, setSel] = useState<string | null>(null), [drag, setDrag] = useState<Drag | null>(null), [tip, setTip] = useState(''), [cat, setCat] = useState<Cat>('event')
  const area = useRef<HTMLDivElement>(null), pal = useRef<HTMLDivElement>(null), past = useRef<Script[][]>([])
  const live = useRef({ scripts, onChange, sel }); live.current = { scripts, onChange, sel }
  useEffect(() => { past.current = []; setSel(null) }, [self])
  const change = useCallback((s: Script[]) => { past.current = [...past.current, live.current.scripts].slice(-60); live.current.onChange(s) }, [])
  const others = Object.fromEntries(sprites.filter((s) => s.id !== self).map((s) => [s.id, s.name]))

  const near = (x: number, y: number, held: GBlock | null): Slot | null => {
    const a = area.current?.getBoundingClientRect()
    if (!a || x < a.left - 40 || x > a.right + 40 || y < a.top - 30 || y > a.bottom + 30) return null
    let best: Slot | null = null, d = Infinity
    area.current!.querySelectorAll<HTMLElement>('[data-gslot]').forEach((s) => {
      const i = s.dataset.gslot!.lastIndexOf(':'), list = s.dataset.gslot!.slice(0, i); if (held && isInside(held, list)) return
      const r = s.getBoundingClientRect(), k = Math.abs(y - (r.top + r.height / 2)) + Math.abs(x - 40 - r.left) * 0.35; if (k < d) { d = k; best = { list, index: +s.dataset.gslot!.slice(i + 1) } }
    })
    return best
  }
  const add = (key: string) => {
    if (locked) return
    const { scripts: ss, sel: at } = live.current
    if (key.startsWith('hat-')) { const s = makeScript(key.slice(4) as HatT, Object.keys(others)[0]); change([...ss, s]); setSel(s.id); setTip(''); sfx('place'); return }
    const b = makeBlock(key as BlockT), cur = at ? findBlock(ss, at) : null, sc = ss.find((s) => s.id === at) ?? ss[ss.length - 1]
    if (b.c && Object.keys(others).length) b.c = { t: 'touch', id: Object.keys(others)[0] }
    if (b.t === 'chase' && !others[b.s ?? '']) b.s = Object.keys(others)[0]
    if (!sc && !cur) { setTip('Алдымен сары оқиға блогын қос. Ол бағдарламаның қашан басталатынын айтады.'); sfx('retry'); return }
    const slot = cur ? (cur.body ? { list: `b:${cur.id}`, index: cur.body.length } : { ...locate(ss, cur.id)!, index: locate(ss, cur.id)!.index + 1 }) : { list: `s:${sc.id}`, index: sc.body.length }
    change(insertBlock(ss, slot, b)); setTip(''); if (cur || defs[b.t].box) setSel(cur?.body && !defs[b.t].box ? cur.id : b.id); sfx('place')
  }
  const del = (id: string) => { const { scripts: ss } = live.current; change(ss.some((s) => s.id === id) ? ss.filter((s) => s.id !== id) : removeBlock(ss, id)); if (sel === id) setSel(null) }
  const startDrag = (e: React.PointerEvent, kind: Drag['kind'], key: string) => {
    if (locked || e.button > 0 || (kind !== 'new' && (e.target as HTMLElement).closest('button,input,select'))) return
    e.stopPropagation()
    const sx = e.clientX, sy = e.clientY, held = kind === 'block' ? findBlock(scripts, key) ?? null : null; let on = false, cur: Drag | null = null
    const mv = (ev: PointerEvent) => {
      if (!on && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return
      on = true; ev.preventDefault()
      const p = pal.current?.getBoundingClientRect(), over = !!p && ev.clientX > p.left && ev.clientX < p.right && ev.clientY > p.top && ev.clientY < p.bottom
      cur = { kind, key, x: ev.clientX, y: ev.clientY, trash: kind !== 'new' && over, slot: over || kind === 'script' || key.startsWith('hat-') ? null : near(ev.clientX, ev.clientY, held) }; setDrag(cur)
    }
    const up = (ev: PointerEvent) => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setDrag(null)
      if (!on) { if (ev.type === 'pointerup') kind === 'new' ? add(key) : setSel((s) => (s === key ? null : key)); return }
      if (ev.type !== 'pointerup' || !cur) return
      const { scripts: ss } = live.current
      if (cur.trash) { del(key); sfx('retry'); return }
      const a = area.current?.getBoundingClientRect(), inside = !!a && ev.clientX > a.left && ev.clientX < a.right && ev.clientY > a.top && ev.clientY < a.bottom
      if (kind === 'new' && key.startsWith('hat-')) { if (inside) add(key); return }
      if (cur.slot) { if (kind === 'new') { const b = makeBlock(key as BlockT); if (b.c && Object.keys(others).length) b.c = { t: 'touch', id: Object.keys(others)[0] }; if (b.t === 'chase' && !others[b.s ?? '']) b.s = Object.keys(others)[0]; change(insertBlock(ss, cur.slot, b)) } else change(moveBlock(ss, key, cur.slot)); sfx('place') }
      else if (kind === 'new' && inside) add(key)
    }
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  useEffect(() => { if (sel && !scripts.some((s) => s.id === sel) && !findBlock(scripts, sel)) setSel(null) }, [scripts, sel])
  const keyDown = (e: React.KeyboardEvent, id: string, isScript: boolean) => {
    if (locked || e.target !== e.currentTarget) return
    const stop = () => { e.preventDefault(); e.stopPropagation() }, l = isScript ? null : locate(scripts, id)
    if (e.key === 'Delete' || e.key === 'Backspace') { stop(); del(id) } else if (e.key === 'Enter' || e.key === ' ') { stop(); setSel(sel === id ? null : id) }
    else if (l && e.key === 'ArrowUp' && l.index > 0) { stop(); change(moveBlock(scripts, id, { ...l, index: l.index - 1 })) } else if (l && e.key === 'ArrowDown') { stop(); change(moveBlock(scripts, id, { ...l, index: l.index + 2 })) }
  }
  const field = (p: Part, i: number, b: GBlock | Script, set: (q: Partial<GBlock>) => void) => {
    if (typeof p === 'string') return <span key={i}>{p}</span>
    const s = b.s ?? '', off = locked
    switch (p.f) {
      case 'n': case 'm': case 'k': return <NumField key={i} off={off} label={{ n: 'Сан', m: 'y мәні', k: 'Секунд' }[p.f]} v={(b as GBlock)[p.f]} onChange={(v) => set({ [p.f]: v })} />
      case 'text': return <input key={i} disabled={off} aria-label="Айтатын сөзі" className={`${box} w-32`} maxLength={60} value={s} onChange={(e) => set({ s: e.target.value })} />
      case 'var': return <Pick key={i} off={off} label="Айнымалы" v={s} list={varNames} onChange={(v) => set({ s: v })} />
      case 'dir': return <Pick key={i} off={off} label="Бағыт" v={s} list={dirNames} onChange={(v) => set({ s: v })} />
      case 'sound': return <Pick key={i} off={off} label="Дыбыс" v={s} list={soundNames} onChange={(v) => { set({ s: v }); tone(v, volume) }} />
      case 'key': return <Pick key={i} off={off} label="Перне" v={s} list={keyNames} onChange={(v) => set({ s: v })} />
      case 'sprite': case 'target': return <Pick key={i} off={off} label="Спрайт" v={s} list={others} onChange={(v) => set({ s: v })} />
      case 'level': return <Pick key={i} off={off} label="Деңгей" v={`${b.n}`} list={Object.fromEntries(Array.from({ length: Math.max(levels, 2) }, (_, k) => [`${k + 1}`, `${k + 1}`]))} onChange={(v) => set({ n: +v })} />
      case 'cond': return <CondField key={i} off={off} c={(b as GBlock).c!} others={others} onChange={(c) => set({ c })} />
    }
  }
  const ring = (id: string, run = false) => (run ? 'shadow-[0_0_0_3px_#fff,0_0_0_7px_#37b983]' : sel === id ? 'shadow-[0_0_0_3px_#fff,0_0_0_6px_#1f41bc]' : '')
  const slotLine = (list: string, index: number, last?: boolean) => { const on = drag?.slot?.list === list && drag.slot.index === index; return <div data-gslot={`${list}:${index}`} className={`relative transition-[height] ${on ? 'h-10' : last ? 'h-2.5' : 'h-1'}`}>{on && <i className="absolute inset-x-0 inset-y-1 min-w-40 rounded-xl border-[3px] border-dashed border-royal bg-royal/10" />}</div> }
  const tools = (id: string, name: string, copy: () => void) => <span className="ml-auto flex pl-1">{sel === id && <button type="button" disabled={locked} onClick={copy} className="grid h-9 w-8 place-items-center rounded-lg opacity-80 hover:opacity-100" aria-label={`«${name}» көшірмесі`}><Copy size={16} /></button>}<button type="button" disabled={locked} onClick={() => del(id)} className="grid h-9 w-8 place-items-center rounded-lg opacity-70 hover:opacity-100" aria-label={`«${name}» өшіру`}><X size={17} /></button></span>
  const inner = (l: GBlock[], key: string): ReactNode => <div className="ml-3.5 min-h-12 min-w-36 rounded-l-2xl bg-white py-0.5 pl-1.5 text-navy">{l.length ? List(l, key) : <>{slotLine(key, 0)}<p className="px-2 py-1.5 text-sm font-bold text-mute">Осында блок сал</p></>}</div>
  const List = (l: GBlock[], key: string): ReactNode => <>{l.map((b, i) => { const d = defs[b.t], c = cats[d.cat], name = d.parts.filter((p) => typeof p === 'string').join(' ') || 'блок'
    return <div key={b.id}>{slotLine(key, i)}<div role="group" tabIndex={0} aria-label={name} data-gblock={b.t} data-id={b.id} onKeyDown={(e) => keyDown(e, b.id, false)} className={`w-fit rounded-2xl ${drag?.key === b.id ? 'opacity-35' : ''} ${ring(b.id)}`} style={{ background: c.color, color: c.ink }}>
      <div onPointerDown={(e) => startDrag(e, 'block', b.id)} className={`flex min-h-11 touch-none select-none flex-wrap items-center gap-1.5 py-1 pl-3 pr-1 text-[15px] font-extrabold ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`}>{d.parts.map((p, k) => field(p, k, b, (q) => change(patchBlock(live.current.scripts, b.id, q))))}{tools(b.id, name, () => { const at = locate(scripts, b.id)!; change(insertBlock(scripts, { ...at, index: at.index + 1 }, cloneBlock(b))) })}</div>
      {b.body && inner(b.body, `b:${b.id}`)}{b.alt && <><div className="flex min-h-9 items-center pl-3 text-[15px] font-extrabold">әйтпесе</div>{inner(b.alt, `e:${b.id}`)}</>}{b.body && <div className="h-3" />}</div></div> })}{slotLine(key, l.length, true)}</>
  const groups = ([['event', hatList.map((h) => `hat-${h}`)], ...(Object.keys(cats) as Cat[]).filter((k) => k !== 'event').map((k) => [k, palette.filter((b) => defs[b].cat === k)] as const)] as [Cat, string[]][]).filter(([, l]) => l.length)
  const many = groups.reduce((a, [, l]) => a + l.length, 0) > 11, shown = many ? groups.filter(([k]) => k === (glow ? groups.find(([, l]) => l.includes(glow))?.[0] : cat)) : groups
  const chip = (key: string) => { const h = key.startsWith('hat-'), parts = h ? hats[key.slice(4) as HatT].parts : defs[key as BlockT].parts, c = h ? cats.event : cats[defs[key as BlockT].cat], about = h ? hats[key.slice(4) as HatT].about : defs[key as BlockT].about
    const text = parts.map((p) => (typeof p === 'string' ? p : { n: '□', m: '□', k: '□', text: '«…»', var: 'Ұпай', dir: 'Оңға', sound: '♪', sprite: '…', target: '…', cond: '⟨шарт⟩', key: '→', level: '2' }[p.f])).join(' ').replace('2 -', '2-')
    return <button key={key} type="button" disabled={locked} title={about} data-gadd={key} onPointerDown={(e) => startDrag(e, 'new', key)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(key) } }} className={`min-h-11 touch-none select-none rounded-2xl px-3 py-1.5 text-left text-[14.5px] font-extrabold leading-tight disabled:opacity-60 ${h ? 'rounded-tl-[22px]' : ''} ${glow === key ? 'tour-on' : ''}`} style={{ background: c.color, color: c.ink, boxShadow: `0 3px 0 ${c.dark}` }}>{text}</button> }
  const T = drag && (drag.kind === 'new' ? drag.key : drag.kind === 'script' ? `hat-${scripts.find((s) => s.id === drag.key)?.hat}` : findBlock(scripts, drag.key)?.t)
  return <div className="grid min-w-0 items-start gap-3 md:grid-cols-[minmax(150px,220px)_minmax(0,1fr)]">
    <section ref={pal} aria-label="Блоктар" className={`rounded-card p-3 ${drag && drag.kind !== 'new' ? (drag.trash ? 'bg-[#ffd9cf]' : 'bg-[#fff0ea]') : 'bg-white'}`}>
      {drag && drag.kind !== 'new' ? <div className="grid min-h-32 place-items-center text-center font-extrabold text-warn"><span><Trash2 className="mx-auto mb-1" />Өшіру үшін осында таста</span></div> : <>
        {many && <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Блок түрлері">{groups.map(([k]) => <button key={k} type="button" role="tab" aria-selected={cat === k} onClick={() => setCat(k)} className="min-h-10 rounded-xl px-2.5 text-sm font-extrabold" style={cat === k ? { background: cats[k].color, color: cats[k].ink } : { background: '#EDF2FC', color: '#10205C' }}>{cats[k].name}</button>)}</div>}
        <div className="grid gap-3">{shown.map(([k, l]) => <div key={k}>{!many && <h3 className="mb-1.5 text-sm text-mute">{cats[k].name}</h3>}<div className="flex flex-wrap gap-2 md:grid">{l.map(chip)}</div></div>)}</div></>}
    </section>
    <section aria-label="Бағдарлама" className="min-w-0 rounded-card bg-white p-3">
      <div className="mb-1 flex items-center justify-between gap-2"><h2 className="text-lg">Бағдарлама</h2><button type="button" className="icon-btn" disabled={locked || !past.current.length} onClick={() => { const p = past.current.pop(); if (p) onChange(p) }} aria-label="Қайтару" title="Қайтару"><Undo2 size={20} /></button></div>
      <div ref={area} className="min-h-52 overflow-auto p-2 lg:max-h-[calc(100dvh-240px)]" data-area onClick={(e) => e.target === e.currentTarget && setSel(null)}>
        <div className="grid gap-4">{scripts.map((s) => { const name = hats[s.hat].parts.filter((p) => typeof p === 'string').join(' '); return <div key={s.id}><div role="group" tabIndex={0} aria-label={name} data-script={s.hat} data-id={s.id} onKeyDown={(e) => keyDown(e, s.id, true)} onPointerDown={(e) => startDrag(e, 'script', s.id)} className={`flex min-h-12 w-fit touch-none select-none flex-wrap items-center gap-1.5 rounded-2xl rounded-tl-[26px] py-1 pl-3.5 pr-1 text-[15px] font-extrabold ${drag?.key === s.id ? 'opacity-35' : ''} ${ring(s.id, running.includes(s.id))}`} style={{ background: cats.event.color, color: cats.event.ink }}>{hats[s.hat].parts.map((p, k) => field(p, k, s, (q) => change(live.current.scripts.map((x) => (x.id === s.id ? { ...x, ...(q as Partial<Script>) } : x)))))}{tools(s.id, name, () => change([...scripts, cloneScript(s)]))}</div>{List(s.body, `s:${s.id}`)}</div> })}</div>
        {!scripts.length && <p className="px-2 py-5 font-bold text-mute">Мұнда әлі блок жоқ. Сары оқиға блогынан баста.</p>}
      </div>{tip && <p role="status" className="rounded-2xl bg-[#fff6d9] px-3 py-2 font-bold">{tip}</p>}</section>
    {T && drag && <div className="pointer-events-none fixed z-50 min-h-11 rounded-2xl px-3 py-2 font-extrabold shadow-2xl" style={{ left: drag.x - 30, top: drag.y - 22, background: T.startsWith('hat-') ? cats.event.color : cats[defs[T as BlockT].cat].color, color: T.startsWith('hat-') ? cats.event.ink : '#fff', rotate: '-3deg' }}>{(T.startsWith('hat-') ? hats[T.slice(4) as HatT].parts : defs[T as BlockT].parts).filter((p) => typeof p === 'string').join(' ')}</div>}
  </div>
}
