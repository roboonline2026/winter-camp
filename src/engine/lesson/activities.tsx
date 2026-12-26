import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, GripVertical, Minus, Play, Plus } from 'lucide-react'
import { useApp } from '@/app/store'
import { db, newId } from '@/app/db'
import { At, Pic, Shapes } from '@/components/ui'
import { Field } from '@/components/scenery'
import { MiniBoard } from '@/engine/program/Board'
import { parse } from '@/engine/program/blocks'
import { run } from '@/engine/program/run'
import { buildWorld } from '@/engine/program/world'
import { contrast } from '@/engine/drawing/color'
import { nodeSvg, type DNode } from '@/engine/drawing/nodes'
import { picture } from '@/content/art'
import { sfx } from '@/engine/sfx'
import { Brush, Bunny, Garland, Penguin, PixelGem, Robot, S, Say, Stairs } from '@/scenes'
import type { Action, Card, LessonStep, SimId } from './types'
import { GameTask, Mix, PointTask } from './gameActivities'
import { BlockView } from '@/engine/game/BlockView'

export interface ActivityProps<K extends Action['kind']> {
  action: Extract<Action, { kind: K }>
  step: LessonStep
  solved: boolean
  onSolve: (msg?: string) => void
  onMistake: (msg?: string) => void
}
export const shuffle = <T,>(a: T[], seed = 7): T[] => {
  const r = [...a]; let s = seed
  for (let i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r.every((v, i) => v === a[i]) ? [...r.slice(1), r[0]] : r
}
const useTime = (on = true) => { const calm = useApp((s) => s.settings.reducedMotion), [t, set] = useState(0); useEffect(() => { if (!on || calm) return; let r = 0; const s = performance.now(), f = (n: number) => { set((n - s) / 1000); r = requestAnimationFrame(f) }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r) }, [on, calm]); return t }
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const Q = ({ children }: { children: ReactNode }) => <h2 className="mb-4 text-center text-xl sm:text-2xl">{children}</h2>

/* ── Сегіз зат ── */
const things: { id: string; name: string; cmd: string[] }[] = [
  { id: 'rabbit', name: 'Қоян', cmd: ['Оңға жүр', 'Секір'] }, { id: 'ball', name: 'Доп', cmd: ['Домала', 'Айнал'] }, { id: 'ship', name: 'Ғарыш кемесі', cmd: ['Жоғары ұш'] }, { id: 'crystal', name: 'Кристалл', cmd: ['Тисе, жоғал', 'Ұпай қос'] },
  { id: 'door', name: 'Есік', cmd: ['Кілт болса, ашыл'] }, { id: 'car', name: 'Көлік', cmd: ['Алға жүр', 'Шетке жетсе, қайт'] }, { id: 'flake', name: 'Қар ұлпасы', cmd: ['Төмен түс', 'Қайтала'] }, { id: 'tree', name: 'Шырша', cmd: ['Оңға еңкей', 'Солға еңкей'] }]
function moveOf(id: string, k: number): string {
  const s = Math.sin(k * Math.PI), w = Math.sin(k * 6.283)
  return { rabbit: `translate(${w * 60} ${-Math.abs(Math.sin(k * 9.42)) * 90})`, ball: `translate(${w * 120} 0) rotate(${w * 200} 300 300)`, ship: `translate(0 ${-s * 260})`, crystal: `translate(300 300) scale(${Math.max(0.01, 1 - s)}) translate(-300 -300)`,
    door: `translate(170 0) scale(${1 - s * 0.72} 1) translate(-170 0)`, car: `translate(${w * 130} 0)`, flake: `translate(0 ${((k * 2) % 1) * 380 - 190}) rotate(${k * 200} 300 300)`, tree: `rotate(${w * 13} 300 560)` }[id] ?? ''
}
function ObjectLab({ action, solved, onSolve }: ActivityProps<'object-lab'>) {
  const [seen, setSeen] = useState<string[]>([]), [on, setOn] = useState<{ id: string; at: number } | null>(null)
  const t = useTime(!!on), start = useRef(0)
  const tap = (id: string) => { start.current = t; setOn({ id, at: t }); sfx(id === 'crystal' ? 'crystal' : 'place'); const n = seen.includes(id) ? seen : [...seen, id]; setSeen(n); if (n.length >= action.min && !solved) setTimeout(() => onSolve(), 1700) }
  const k = on ? Math.min(1, (t - on.at) / 1.6) : 0
  return <div><p className="mb-3 text-center font-extrabold">Іске қосылды: {seen.length} / {action.min}</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
    {things.map((o) => <button key={o.id} onClick={() => tap(o.id)} className={`overflow-hidden rounded-[22px] border-[3px] text-left transition-colors ${seen.includes(o.id) ? 'border-good' : 'border-white hover:border-royal'}`} style={{ background: '#BFDCFF' }}>
      <svg viewBox="0 0 600 600" className="mx-auto h-28 w-full sm:h-36" aria-hidden><path d="M-400 500Q300 430 1000 500V620H-400Z" fill="#fff" />{o.id === 'door' && <rect x="196" y="116" width="208" height="414" fill="#FFE9A8" />}<g transform={on?.id === o.id ? moveOf(o.id, k) : ''}><Shapes nodes={picture(o.id)} /></g></svg>
      <div className="min-h-[86px] bg-white p-2.5"><b>{o.name}</b><div className="mt-1 flex flex-wrap gap-1">{seen.includes(o.id) ? o.cmd.map((c, i) => <span key={c} className={`rounded-lg px-2 py-0.5 text-[13px] font-bold text-white ${i ? 'bg-good' : 'bg-royal'}`}>{c}</span>) : <span className="text-sm text-mute">Басып көр</span>}</div></div></button>)}
  </div></div>
}

/* ── Таңдау ── */
function Choice({ action, solved, onSolve, onMistake }: ActivityProps<'choice'>) {
  const [pick, setPick] = useState<string | null>(null), [bad, setBad] = useState<string[]>([])
  const o = action.options.find((k) => k.id === pick)
  const w = action.board && buildWorld(action.board)
  const choose = (id: string) => { setPick(id); const k = action.options.find((x) => x.id === id)!; if (id === action.correct) setTimeout(() => onSolve(k.why), action.board ? 1900 : 250); else { setBad([...bad, id]); setTimeout(() => onMistake(k.why), action.board ? 1900 : 0) } }
  return <div className="mx-auto max-w-3xl"><Q>{action.question}</Q>
    <div className={action.pic || action.code || w ? 'grid items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]' : ''}>
      {action.code && <div className="w-fit justify-self-center rounded-[22px] bg-white p-4"><BlockView scripts={action.code} sprites={[{ id: 'hero', name: 'Кейіпкерім' }, { id: 'gem', name: 'Кристалл' }, { id: 'cloud', name: 'Боран' }, { id: 'door', name: 'Есік' }]} /></div>}
      {action.pic && <Pic id={action.pic} className="mx-auto w-full max-w-60 rounded-[26px] bg-[#cfe0fb]" />}
      {w && <MiniBoard key={pick ?? 'x'} world={w} frames={o?.commands ? run(w, parse(o.commands)).frames : []} />}
      {!action.pic && !w && action.question.includes('шам') && <svg viewBox="0 0 800 300" className="mx-auto mb-4 w-full max-w-lg overflow-hidden rounded-[24px]" aria-hidden><g transform="translate(0 -140)"><Field night /><ellipse cx="520" cy="290" rx="180" ry="150" fill="#FFD76A" opacity={pick === 'on' ? 0.4 : 0} /><At id="lamp" x={520} y={420} s={270} o={pick === 'on' ? 1 : 0.5} /><g style={{ transition: 'transform 1s', transform: pick === 'go' ? 'translateX(330px)' : 'none' }}><Robot x={360} y={420} s={230} /></g>{pick === 'nice' && <Say x={360} y={220} lines={['Түсінбедім…']} />}</g></svg>}
      <div className="grid gap-3">{action.options.map((k) => <button key={k.id} disabled={solved || bad.includes(k.id)} onClick={() => choose(k.id)} className={`opt ${solved && k.id === action.correct ? 'opt-good' : bad.includes(k.id) ? 'opt-bad' : ''}`}>
        {k.color && <i className="h-9 w-9 shrink-0 rounded-full" style={{ background: k.color }} />}{k.pic && <Pic id={k.pic} className="w-12 shrink-0" />}<span>{k.text}</span></button>)}</div>
    </div></div>
}

/* ── Спрайттарды табу ── */
function FindSprites({ onSolve, onMistake, solved }: ActivityProps<'find-sprites'>) {
  const [got, setGot] = useState<string[]>([]), [miss, setMiss] = useState<[number, number] | null>(null), t = useTime()
  const sp = [{ id: 'ball', x: 330 + Math.sin(t) * 50, y: 412, s: 74 }, { id: 'flake', x: 150 + Math.sin(t * 0.8) * 26, y: 180 + Math.sin(t * 1.3) * 40, s: 80 }, { id: 'penguin', x: 560 + Math.sin(t * 0.7) * 60, y: 408, s: 120 }, { id: 'crystal', x: 420, y: 235 + Math.sin(t * 2) * 14, s: 70 }]
  const names: Record<string, string> = { ball: 'Доп', flake: 'Қар ұлпасы', penguin: 'Пингвин', crystal: 'Кристалл' }
  const tap = (id: string) => { if (got.includes(id)) return; const n = [...got, id]; setGot(n); sfx('crystal'); if (n.length === 4 && !solved) setTimeout(() => onSolve(), 500) }
  return <div><p className="mb-2 text-center font-extrabold">Табылды: {got.length} / 4 {got.length > 0 && <span className="text-good">· {got.map((g) => names[g]).join(', ')}</span>}</p>
    <svg viewBox="0 0 800 450" className="fit-scene w-full rounded-[24px]" role="group" aria-label="Қысқы сахна">
      <g onClick={(e) => { const m = (e.currentTarget as SVGGElement).getScreenCTM()!.inverse(); setMiss([e.clientX * m.a + m.e, e.clientY * m.d + m.f]); onMistake() }}><Field lake /><At id="house" x={690} y={372} s={150} /><At id="tree" x={90} y={386} s={170} /><At id="tree" x={250} y={352} s={110} /></g>
      {miss && <g transform={`translate(${miss[0]} ${miss[1]})`} pointerEvents="none"><rect x="-62" y="-52" width="124" height="38" rx="19" fill="#10205C" /><text y="-26" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff">Бұл – фон</text></g>}
      {sp.map((s) => <g key={s.id} role="button" tabIndex={0} aria-label={got.includes(s.id) ? `${names[s.id]}, табылды` : 'Қозғалып тұрған нысан'} className="cursor-pointer" onClick={() => tap(s.id)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && tap(s.id)}><circle cx={s.x} cy={s.y - s.s * 0.45} r={s.s * 0.62} fill={got.includes(s.id) ? '#FFC93C' : 'transparent'} opacity=".55" /><At id={s.id} x={s.x} y={s.y} s={s.s} /></g>)}
    </svg></div>
}

/* ── Топқа бөлу ── */
function Classify({ action, onSolve, onMistake, solved }: ActivityProps<'classify'>) {
  const [i, setI] = useState(0), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null), [done, setDone] = useState<string[]>([])
  const it = action.items[i]
  const put = (bin: string) => {
    if (!it || solved) return
    if (bin !== it.bin) { setNote({ ok: false, text: it.why }); sfx('retry'); onMistake(it.why); return }
    sfx('place'); setNote({ ok: true, text: it.why }); setDone([...done, it.id])
    if (i === action.items.length - 1) { setI(i + 1); setTimeout(() => onSolve(), 900) } else setI(i + 1)
  }
  return <div className="mx-auto max-w-2xl">
    <p className="mb-3 text-center font-extrabold">{Math.min(i + 1, action.items.length)} / {action.items.length}</p>
    <div className="mx-auto mb-5 flex min-h-[170px] max-w-md items-center justify-center gap-5 rounded-[24px] bg-white p-5" draggable={!!it} onDragStart={(e) => e.dataTransfer.setData('text', it?.id ?? '')}>
      {it ? <>{it.pic && <Pic id={it.pic} className="w-24 shrink-0" />}{it.color && <i className="h-24 w-24 shrink-0 rounded-full" style={{ background: it.color }} />}<b className="text-xl">{it.text}</b></> : <b className="text-xl text-good">Барлығы бөлінді!</b>}</div>
    <div className="grid grid-cols-2 gap-4">{action.bins.map((b) => <button key={b.id} disabled={!it} onClick={() => put(b.id)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); put(b.id) }} className="min-h-[120px] rounded-[24px] border-[3px] border-dashed border-royal bg-ice p-4 text-xl font-extrabold text-royal hover:bg-white">{b.title}
      <span className="mt-2 flex flex-wrap justify-center gap-1.5">{action.items.filter((k) => k.bin === b.id && done.includes(k.id)).map((k) => k.pic ? <Pic key={k.id} id={k.pic} className="w-9" /> : <i key={k.id} className="h-7 w-7 rounded-full" style={{ background: k.color }} />)}</span></button>)}</div>
    {note && <p role="status" className={`mt-4 rounded-2xl px-4 py-2.5 text-center font-bold ${note.ok ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>{note.text}</p>}</div>
}

function Costume({ action, onSolve, solved }: ActivityProps<'costume'>) {
  const [n, setN] = useState(0)
  return <div className="text-center"><svg viewBox="0 0 800 380" className="fit-scene w-full rounded-[24px]" style={{ ["--scene-chrome" as string]: "400px" }} aria-hidden><g transform="translate(0 -60)"><Field /><Penguin costume={(n % 2) as 0 | 1} x={110 + n * 90} y={404} s={250} /></g></svg>
    <p className="my-3 font-extrabold">{(n % 2) + 1}-костюм · {Math.min(n, action.min)} / {action.min}</p>
    <button className="btn btn-primary" disabled={solved} onClick={() => { sfx('step'); setN(n + 1); if (n + 1 === action.min) setTimeout(() => onSolve(), 400) }}>Келесі костюм</button></div>
}

function Match({ action, onSolve, onMistake }: ActivityProps<'match'>) {
  const right = useMemo(() => shuffle(action.pairs, 11), [action])
  return <Pairs pairs={action.pairs} right={right} onDone={onSolve} onMiss={onMistake} />
}
export function Pairs({ pairs, right, onDone, onMiss }: { pairs: { a: string; b: string }[]; right: { a: string; b: string }[]; onDone: () => void; onMiss: () => void }) {
  const [a, setA] = useState<string | null>(null), [ok, setOk] = useState<string[]>([]), [bad, setBad] = useState<string | null>(null)
  const pick = (b: string) => {
    if (!a) return
    if (pairs.find((p) => p.a === a)!.b === b) { const n = [...ok, a]; setOk(n); setA(null); setBad(null); sfx('place'); if (n.length === pairs.length) setTimeout(onDone, 400) } else { setBad(b); sfx('retry'); onMiss() }
  }
  const col = ['#1F41BC', '#14845C', '#7446C9', '#C2501F', '#0F7F9E']
  const tone = (w: string) => (ok.includes(w) ? { background: col[ok.indexOf(w)], color: '#fff', borderColor: 'transparent' } : undefined)
  return <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3 sm:gap-8">
    <div className="grid content-start gap-3">{pairs.map((p) => <button key={p.a} disabled={ok.includes(p.a)} aria-pressed={a === p.a} onClick={() => { setA(p.a); setBad(null); sfx('tap') }} className={`opt justify-center text-center ${a === p.a ? '!border-royal !bg-ice ring-4 ring-royal/20' : ''}`} style={tone(p.a)}>{p.a}</button>)}</div>
    <div className="grid content-start gap-3">{right.map((p) => <button key={p.b} disabled={ok.includes(p.a) || !a} onClick={() => pick(p.b)} className={`opt ${bad === p.b ? 'opt-bad' : ''}`} style={tone(p.a)}>{p.b}</button>)}</div></div>
}

function Zoom({ onSolve, solved }: ActivityProps<'zoom'>) {
  const [z, setZ] = useState(0), cell = 5 + z * 0.55
  return <div className="mx-auto max-w-2xl text-center"><svg viewBox="0 0 800 400" className="fit-scene w-full rounded-[24px]" style={{ background: '#D5E4FC' }} role="img" aria-label="Кристалл суреті"><PixelGem x={400 - cell * 4} y={200 - cell * 4} cell={cell} gap={z > 45 ? 1.5 : -0.4} /></svg>
    <label className="mt-4 block font-extrabold">Үлкейту: {1 + Math.round(z / 10)} есе<input type="range" min="0" max="100" value={z} onChange={(e) => { const v = +e.target.value; setZ(v); if (v >= 78 && !solved) onSolve() }} className="mt-2 h-10 w-full accent-royal" /></label></div>
}

/* ── 8×8 ── */
export const pixelsToUrl = (px: (string | null)[]) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; px.forEach((p, i) => { if (p) { g.fillStyle = p; g.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32) } }); return c.toDataURL() }
function Pixel({ action, onSolve, onMistake, solved }: ActivityProps<'pixel'>) {
  const keys = Object.keys(action.colors), [c, setC] = useState(keys[0]), [g, setG] = useState<(string | null)[]>(Array(64).fill(null)), [wrong, setWrong] = useState<number[]>([]), paint = useRef<string | null | undefined>(undefined)
  const want = action.target?.join('')
  const set = (i: number, v: string | null) => { if (solved) return; setWrong([]); setG((o) => o.map((k, j) => (j === i ? v : k))) }
  const cellAt = (e: React.PointerEvent) => { const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null; return el?.dataset.i ? +el.dataset.i : -1 }
  const checkIt = async () => {
    if (want) { const w = g.flatMap((v, i) => ((v ?? '.') === want[i] ? [] : [i])); setWrong(w); w.length ? onMistake(`${w.length} торкөз үлгіден өзгеше. Қызыл нүктелерді тексер.`) : onSolve(); return }
    const n = g.filter(Boolean).length, k = new Set(g.filter(Boolean)).size
    if (n < (action.minPixels ?? 0) || k < (action.minColors ?? 0)) return onMistake(`Әзірге ${n} торкөз, ${k} түс. Кемінде ${action.minPixels} торкөз және ${action.minColors} түс керек.`)
    const pixels = g.map((v) => (v ? action.colors[v] : null)), now = Date.now()
    try { await db.put({ id: newId(), name: 'Пиксель суретім', createdAt: now, updatedAt: now, thumb: pixelsToUrl(pixels), data: { kind: 'pixel', pixels } }); onSolve() } catch { onSolve('Керемет! Бірақ браузер суретті сақтай алмады.') }
  }
  return <div className="flex flex-wrap items-center justify-center gap-6">
    {action.target && <div><p className="mb-2 text-center font-extrabold">Үлгі</p><div className="grid w-40 grid-cols-8 overflow-hidden rounded-xl bg-white">{[...want!].map((k, i) => <i key={i} className="aspect-square border border-ice" style={{ background: action.colors[k] }} />)}</div></div>}
    <div><div className="grid w-[min(82vw,360px)] touch-none select-none grid-cols-8 overflow-hidden rounded-2xl border-[3px] border-line bg-white" role="group" aria-label="Пиксель торы"
      onPointerDown={(e) => { const i = cellAt(e); if (i < 0) return; paint.current = g[i] === c ? null : c; set(i, paint.current); sfx('tap') }} onPointerMove={(e) => { if (paint.current === undefined) return; const i = cellAt(e); if (i >= 0 && g[i] !== paint.current) set(i, paint.current) }} onPointerUp={() => (paint.current = undefined)} onPointerLeave={() => (paint.current = undefined)}>
      {g.map((v, i) => <button key={i} data-i={i} aria-label={`${Math.floor(i / 8) + 1}-қатар, ${(i % 8) + 1}-баған${v ? ', боялған' : ''}`} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(i, v === c ? null : c) } }} className="grid aspect-square place-items-center border border-[#dfe7f8]" style={{ background: v ? action.colors[v] : undefined }}>{wrong.includes(i) && <i className="pointer-events-none h-2.5 w-2.5 rounded-full bg-[#e8483f] ring-2 ring-white" />}</button>)}</div></div>
    <div className="flex max-w-44 flex-wrap justify-center gap-2.5">{keys.map((k) => <button key={k} aria-label={`Түс ${action.colors[k]}`} aria-pressed={c === k} onClick={() => setC(k)} className={`h-12 w-12 rounded-2xl border-2 border-[#b9c7e8] ${c === k ? 'ring-4 ring-royal ring-offset-2' : ''}`} style={{ background: action.colors[k] }} />)}
      <button className="btn btn-primary mt-2 w-full" disabled={solved} onClick={checkIt}><Check size={20} />{want ? 'Тексеру' : 'Дайын'}</button></div></div>
}

/* ── Пішіндерден жинау ── */
const sig = (n: DNode) => `${n.type}|${Math.round(n.w)}|${Math.round(n.h)}|${n.fill}`
function Compose({ action, onSolve, onMistake }: ActivityProps<'compose'>) {
  const all = useMemo(() => picture(action.picture).filter((n) => n.w > 30 || n.h > 30), [action.picture]), tiny = useMemo(() => picture(action.picture).filter((n) => !(n.w > 30 || n.h > 30)), [action.picture])
  const tray = useMemo(() => shuffle(all, 5), [all]), [placed, setPlaced] = useState<string[]>([]), [pick, setPick] = useState<DNode | null>(null)
  const done = placed.length === all.length
  const put = (slot: DNode) => {
    if (!pick || placed.includes(slot.id)) return
    if (sig(pick) !== sig(slot)) { sfx('retry'); onMistake(); return }
    // Бірдей бөлшектің кез келгені сәйкес келеді, сондықтан ұяшыққа өзіне тиесілі бөлшек есептеледі
    const n = [...placed, slot.id]; setPlaced(n); setPick(null); sfx('place'); if (n.length === all.length) setTimeout(() => onSolve(), 700)
  }
  const used = (n: DNode) => { const same = tray.filter((k) => sig(k) === sig(n)); return same.indexOf(n) < all.filter((k) => sig(k) === sig(n) && placed.includes(k.id)).length }
  const slotTap = (e: React.MouseEvent<SVGSVGElement>) => { const m = e.currentTarget.getScreenCTM()!.inverse(), x = e.clientX * m.a + m.e, y = e.clientY * m.d + m.f; const c = all.filter((n) => !placed.includes(n.id) && x > n.x - 8 && y > n.y - 8 && x < n.x + n.w + 8 && y < n.y + n.h + 8); const best = c.find((n) => pick && sig(n) === sig(pick)) ?? c.sort((p, q) => p.w * p.h - q.w * q.h)[0]; if (best) put(best) }
  return <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
    <svg viewBox="0 0 600 600" onClick={slotTap} className="mx-auto w-full max-w-[420px] rounded-[24px] bg-[#cfe0fb]" role="img" aria-label="Жиналатын сурет">
      {all.map((n) => placed.includes(n.id) ? <g key={n.id} dangerouslySetInnerHTML={{ __html: nodeSvg(n, 'p') }} /> : <g key={n.id} opacity={pick && sig(pick) === sig(n) ? 1 : 0.55} dangerouslySetInnerHTML={{ __html: nodeSvg({ ...n, fill: pick && sig(pick) === sig(n) ? '#FFF3CF' : null, stroke: pick && sig(pick) === sig(n) ? '#FFC93C' : '#1F41BC', sw: 5 }, 'p') }} />)}
      {done && <Shapes nodes={tiny} prefix="t" />}</svg>
    <div className="flex flex-wrap justify-center gap-2.5" role="group" aria-label="Пішіндер">{tray.map((n) => used(n) ? null : <button key={n.id} aria-pressed={pick === n} aria-label={{ ellipse: 'Дөңгелек', rect: 'Төртбұрыш', triangle: 'Үшбұрыш', line: 'Сызық', path: 'Сызық', polygon: 'Көпбұрыш', group: '' }[n.type]} onClick={() => { setPick(n); sfx('tap') }} onDoubleClick={() => { const s = all.find((k) => !placed.includes(k.id) && sig(k) === sig(n)); if (s) put(s) }}
      className={`grid h-[84px] w-[84px] place-items-center rounded-2xl bg-white ${pick === n ? 'ring-4 ring-lamp' : ''}`}><svg viewBox={`${n.x - 14} ${n.y - 14} ${n.w + 28} ${n.h + 28}`} style={{ width: 26 + Math.min(44, n.w / 5), height: 26 + Math.min(44, n.h / 5) }} aria-hidden><g dangerouslySetInnerHTML={{ __html: nodeSvg({ ...n, rot: 0, stroke: n.stroke ?? '#10205C', sw: n.type === 'line' ? n.sw : 5 }, 's') }} /></svg></button>)}
      {done && <p className="text-xl font-extrabold text-good">Сурет жиналды!</p>}</div></div>
}

function Contrast({ action, onSolve, onMistake, solved }: ActivityProps<'contrast'>) {
  const [c, setC] = useState(action.colors[0]), v = action.backgrounds.map((b) => contrast(c, b.color)), ok = v.every((k) => k >= action.min)
  return <div className="mx-auto max-w-3xl"><div className="grid grid-cols-2 gap-3">{action.backgrounds.map((b, i) => <div key={b.name} className="rounded-[24px] border-2 border-line p-2 text-center" style={{ background: b.color }}><svg viewBox="0 0 400 330" className="w-full" aria-hidden><Bunny x={200} y={318} s={330} fill={c} /></svg><p className={`rounded-xl px-2 py-1.5 font-extrabold ${v[i] >= action.min ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>{b.name}: {v[i] >= action.min ? 'анық көрінеді' : 'нашар көрінеді'}</p></div>)}</div>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action.colors.map((k) => <button key={k} disabled={solved} aria-label={`Түс ${k}`} aria-pressed={c === k} onClick={() => { setC(k); sfx('tap') }} className={`h-14 w-14 rounded-full border-2 border-[#b9c7e8] ${c === k ? 'ring-4 ring-royal ring-offset-2' : ''}`} style={{ background: k }} />)}<button className="btn btn-primary" disabled={solved} onClick={() => (ok ? onSolve() : onMistake())}><Check size={20} />Осыны таңдаймын</button></div></div>
}

/* ── Рет ── */
/** Алгоритмнің нәтижесі: орындалған карточкаларға қарай көрініс өзгереді, қате рет бірден көзге түседі. */
export function Sim({ sim, did, fail }: { sim: SimId; did: string[]; fail?: string }) {
  const has = (k: string) => did.includes(k), t = useTime()
  const shake = fail ? Math.sin(t * 16) * 3 : 0
  if (sim === 'teeth') return <S label="Тіс тазалау"><rect width="800" height="450" fill="#DCE8FF" /><path d="M0 340h800v110H0z" fill="#BED3F7" /><g transform={`translate(${shake} 0)`}><ellipse cx="250" cy="200" rx="170" ry="150" fill="#9DB4DE" stroke="#10205C" strokeWidth="7" /><circle cx="190" cy="140" r="20" fill="#10205C" /><circle cx="310" cy="140" r="20" fill="#10205C" /><rect x="150" y="212" width="200" height="76" rx="30" fill="#7A2B3A" /><g fill={has('brush') && has('paste') ? '#fff' : '#E9D58A'}>{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={164 + i * 35} y="216" width="31" height="32" rx="7" />)}</g>
    {has('brush') && has('paste') && !has('rinse') && [0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={170 + i * 32} cy={266 + (i % 2) * 14} r="17" fill="#fff" opacity=".9" />)}{has('rinse') && <path d="M370 160l12 26 28 4-20 20 5 28-25-14-25 14 5-28-20-20 28-4z" fill="#FFC93C" />}</g>
    <Brush x={fail === 'brush' || (has('brush') && !has('rinse')) ? 230 + Math.sin(t * 9) * 20 : 500} y={fail === 'brush' || (has('brush') && !has('rinse')) ? 236 : 130} paste={has('paste') && !has('rinse')} />
    <g transform="translate(600 330)"><rect x="-90" y="-56" width="150" height="58" rx="16" fill="#2EC4B6" /><text x="-15" y="-18" textAnchor="middle" fontSize="26" fontWeight="850" fill="#fff">паста</text>{has('open') ? <rect x="90" y="-26" width="28" height="28" rx="6" fill="#10205C" /> : <rect x="60" y="-46" width="28" height="38" rx="6" fill="#10205C" />}</g></S>
  if (sim === 'snowman') {
    const y = (k: string, need: string, good: number, r: number) => (has(need) || k === 'big' ? good : 404 - r)
    const x = (k: string, need: string, off: number) => (has(need) || k === 'big' ? 400 : 400 + off)
    const ball = (k: string, need: string, cy: number, r: number, off: number) => (has(k) || fail === k) && <circle cx={x(k, need, off) + (fail === k ? shake : 0)} cy={y(k, need, cy, r)} r={r} fill="#fff" stroke="#10205C" strokeWidth="6" />
    return <S label="Аққала"><Field />{ball('big', '', 326, 80, 0)}{ball('mid', 'big', 204, 56, 170)}{ball('small', 'mid', 112, 42, -190)}
      {has('small') && has('mid') && <g fill="#10205C"><circle cx="386" cy="104" r="5" /><circle cx="416" cy="104" r="5" /></g>}
      {(has('nose') || fail === 'nose') && (has('small') ? <path d="M400 112l52 8-52 10z" fill="#FF8A1F" /> : <path d={`M${560 + shake} 392l58 6-58 12z`} fill="#FF8A1F" />)}</S>
  }
  if (sim === 'sandwich') {
    const L: Record<string, { c: string; h: number }> = { bread: { c: '#D9A05F', h: 40 }, butter: { c: '#FFE27A', h: 14 }, cheese: { c: '#FFC21A', h: 22 }, top: { c: '#C98A48', h: 44 } }
    let y = 356
    return <S label="Бутерброд"><rect width="800" height="450" fill="#FFE9D2" /><ellipse cx="400" cy="368" rx="240" ry="30" fill="#fff" stroke="#D5DFF5" strokeWidth="6" />{[...did, ...(fail ? [fail] : [])].map((k, i) => { const l = L[k]; y -= l.h; return <rect key={k + i} x={(k === 'cheese' ? 262 : 280) + (fail === k ? shake : 0)} y={y} width={k === 'cheese' ? 276 : 240} height={l.h} rx={k === 'top' ? 22 : 9} fill={l.c} stroke="#7A5230" strokeWidth="3" /> })}</S>
  }
  if (sim === 'school') {
    const up = has('wake'), out = has('go') || fail === 'go'
    return <S label="Мектепке жиналған робот"><rect width="800" height="450" fill={out ? '#BFDCFF' : '#FFE9D2'} /><path d="M0 380h800v70H0z" fill={out ? '#fff' : '#D9B98E'} />{!out && <g><rect x="60" y="300" width="300" height="80" rx="18" fill="#6A5AE0" /><rect x="60" y="250" width="30" height="130" rx="8" fill="#6B4128" /><path d="M620 120h110v260H620z" fill="#8A5A3B" /></g>}{out && <At id="house" x={130} y={390} s={250} />}
      <g transform={`translate(${(out ? 520 : up ? 460 : 220) + shake} ${up || out ? 384 : 312}) rotate(${up || out ? 0 : -90})`}><g transform={up || out ? '' : 'translate(0 70)'}><Robot x={0} y={0} s={260} />{has('dress') && <g><rect x="-50" y="-114" width="100" height="84" rx="16" fill="#E8483F" /><path d="M0-114v84" stroke="#fff" strokeWidth="4" /></g>}{has('bag') && <rect x="38" y="-116" width="46" height="74" rx="14" fill="#FFC93C" stroke="#10205C" strokeWidth="5" />}</g></g>{!up && !out && <text x="330" y="210" fontSize="40" fontWeight="900" fill="#6A5AE0">З-з-з</text>}</S>
  }
  if (sim === 'layers') {
    const all = [...did, ...(fail ? [fail] : [])]
    return <S label="Фон қабаттары"><rect width="800" height="450" fill="#fff" />{all.map((id) => <g key={id} opacity={fail === id ? 0.93 : 1}>{id === 'sky' && <><rect width="800" height="450" fill="#BFDCFF" /><circle cx="650" cy="90" r="42" fill="#FFF3CF" /></>}{id === 'peaks' && <g>{[[-40, 330], [230, 380], [520, 340]].map(([x, w]) => <g key={x}><path d={`M${x} 350L${x + w / 2} ${110 + x / 12}L${x + w} 350z`} fill="#7FA4E4" /><path d={`M${x + w / 2} ${110 + x / 12}l44 62-26-8-18 18-18-18-26 8z`} fill="#fff" /></g>)}</g>}{id === 'snow' && <path d="M-10 330Q200 280 420 326T810 312V460H-10z" fill="#EDF4FF" />}{id === 'near' && <><At id="tree" x={110} y={440} s={300} /><At id="tree" x={700} y={446} s={340} /></>}</g>)}</S>
  }
  if (sim === 'plan') {
    const pic: Record<string, [string, string, string]> = { menu: ['Мәзір', 'Бастау', '#1F41BC'], level: ['1-деңгей', 'Ұпай: 0', '#14845C'], check: ['Шарт', 'Ұпай > 9?', '#B4501A'], win: ['Жеңіс!', 'Қайта ойнау', '#C93A30'] }
    return <S label="Ойынның жүру жолы"><rect width="800" height="450" fill="#EDF2FC" />{[...did, ...(fail ? [fail] : [])].map((id, i) => <g key={id} transform={`translate(${26 + i * 192} ${140 + (fail === id ? shake : 0)})`}><rect width="172" height="150" rx="22" fill={pic[id][2]} stroke={fail === id ? '#FFC93C' : 'none'} strokeWidth="8" /><text x="86" y="62" textAnchor="middle" fontSize="27" fontWeight="900" fill="#fff">{pic[id][0]}</text><rect x="16" y="88" width="140" height="40" rx="13" fill="#fff" /><text x="86" y="115" textAnchor="middle" fontSize="18" fontWeight="800" fill="#10205C">{pic[id][1]}</text>{i > 0 && <path d="M-18 75h14m-8-8l8 8-8 8" stroke="#10205C" strokeWidth="4" fill="none" />}</g>)}</S>
  }
  const last = fail ?? did[did.length - 1], c = { red: '#E8483F', yellow: '#FFC93C', green: '#37B983' }
  return <S label="Бағдаршам"><rect width="800" height="450" fill="#BFDCFF" /><path d="M0 330h800v120H0z" fill="#5B6B94" /><path d="M20 392h100M200 392h100M380 392h100M560 392h100" stroke="#fff" strokeWidth="9" /><rect x="586" y="250" width="16" height="100" fill="#10205C" /><rect x="540" y="30" width="108" height="236" rx="26" fill="#10205C" />{(['red', 'yellow', 'green'] as const).map((k, i) => <circle key={k} cx="594" cy={74 + i * 74} r="29" fill={last === k ? c[k] : '#33447F'} />)}<At id="car" x={last === 'green' && !fail ? 260 + ((t * 120) % 560) : 230 + shake} y={420} s={230} /></S>
}
export function OrderList({ cards, setCards, active, bad, locked }: { cards: Card[]; setCards: (c: Card[]) => void; active?: string; bad?: string; locked?: boolean }) {
  const box = useRef<HTMLOListElement>(null), drag = useRef<string | null>(null), [held, setHeld] = useState<string | null>(null)
  const mv = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= cards.length) return; const c = [...cards]; [c[i], c[j]] = [c[j], c[i]]; setCards(c); sfx('tap') }
  const over = (e: React.PointerEvent) => {
    if (!drag.current || !box.current) return
    const els = [...box.current.children] as HTMLElement[], from = cards.findIndex((c) => c.id === drag.current)
    const to = els.findIndex((x) => { const r = x.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom })
    if (to >= 0 && to !== from) { const c = [...cards], [x] = c.splice(from, 1); c.splice(to, 0, x); setCards(c) }
  }
  const drop = () => { if (drag.current) sfx('place'); drag.current = null; setHeld(null) }
  return <ol ref={box} className="grid gap-2.5">{cards.map((c, i) => <li key={c.id} className={`flex items-center gap-1.5 rounded-2xl border-[3px] bg-white p-1.5 font-extrabold ${active === c.id ? 'border-lamp bg-[#fff8e4]' : bad === c.id ? 'border-[#e08a4f] bg-warn-soft' : held === c.id ? 'border-royal shadow-lg' : 'border-line'}`}>
    <span className={`flex min-h-11 flex-1 touch-none select-none items-center gap-2 pl-1 ${locked ? '' : 'cursor-grab'}`} onPointerDown={(e) => { if (locked) return; drag.current = c.id; setHeld(c.id); e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={over} onPointerUp={drop} onPointerCancel={drop}><GripVertical size={20} className="shrink-0 text-[#9fb0d8]" /><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ice text-royal">{i + 1}</span>{c.text}</span>
    <button className="icon-btn !min-w-10" disabled={locked || !i} onClick={() => mv(i, -1)} aria-label={`«${c.text}» жоғары`}><ArrowUp size={19} /></button><button className="icon-btn !min-w-10" disabled={locked || i === cards.length - 1} onClick={() => mv(i, 1)} aria-label={`«${c.text}» төмен`}><ArrowDown size={19} /></button></li>)}</ol>
}
function Order({ action, onSolve, onMistake, solved }: ActivityProps<'order'>) {
  const [cards, setCards] = useState(() => shuffle(action.cards, 3)), [did, setDid] = useState<string[]>([]), [active, setActive] = useState<string>(), [fail, setFail] = useState<{ id: string; why: string } | null>(null), [busy, setBusy] = useState(false)
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const go = async () => {
    setBusy(true); setFail(null); setDid([])
    const done: string[] = []
    for (const c of cards) {
      if (!alive.current) return
      setActive(c.id)
      const r = action.rules.find((k) => k.after === c.id && !done.includes(k.before))
      await wait(650)
      if (r) { setFail({ id: c.id, why: r.why }); setActive(undefined); setBusy(false); sfx('crash'); onMistake(r.why); return }
      done.push(c.id); setDid([...done]); sfx('step'); await wait(500)
    }
    if (!alive.current) return
    setActive(undefined); setBusy(false); onSolve()
  }
  return <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"><div className="overflow-hidden rounded-[24px]"><Sim sim={action.sim} did={did} fail={fail?.id} /></div>
    <div><OrderList cards={cards} setCards={(c) => { setCards(c); setFail(null); setDid([]) }} active={active} bad={fail?.id} locked={busy || solved} /><button className="btn btn-primary mt-4 w-full" disabled={busy || solved} onClick={go}><Play size={20} />Іске қосу</button></div></div>
}

function Repeat({ action, onSolve, onMistake, solved }: ActivityProps<'repeat'>) {
  const [n, setN] = useState(2), [k, setK] = useState(0), [busy, setBusy] = useState(false), raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const go = () => {
    setBusy(true); const s = performance.now(), each = 620; let last = -1
    const f = (now: number) => { const v = Math.min(n, (now - s) / each); setK(v); if (Math.floor(v) !== last) { last = Math.floor(v); if (v < n) sfx('step') } if (v < n) { raf.current = requestAnimationFrame(f); return } setBusy(false); if (n === action.answer) onSolve(); else onMistake(action.scene === 'stairs' ? (n < action.answer ? `Робот ${n} саты көтеріліп, тоқтап қалды.` : 'Робот есіктен өтіп, қабырғаға тірелді.') : `Гирлянда ${n} рет жыпылықтады. Бізге үш рет керек.`) }
    raf.current = requestAnimationFrame(f)
  }
  return <div className="mx-auto max-w-3xl"><div className="overflow-hidden rounded-[24px]"><S label="Қайталау көрінісі"><rect width="800" height="450" fill={action.scene === 'stairs' ? '#A9C8F5' : '#152767'} />{action.scene === 'stairs' ? <><At id="door" x={110 + 6.9 * 74 + 40} y={400 - 6 * 40} s={120} /><Stairs n={action.answer} at={k} /></> : <><Garland on={busy && k % 1 < 0.5} y={110} /><text x="400" y="350" textAnchor="middle" fontSize="64" fontWeight="900" fill="#FFC93C">{Math.floor(k)}</text></>}</S></div>
    <div className="mt-5 flex flex-wrap items-center justify-center gap-4"><div className="flex items-center gap-2 rounded-[20px] bg-[#7446c9] p-2 pl-5 text-xl font-extrabold text-white">Қайтала<button className="grid h-11 w-11 place-items-center rounded-xl bg-white/20" disabled={busy || solved} onClick={() => { setN(Math.max(1, n - 1)); setK(0) }} aria-label="Азайту"><Minus /></button><b className="w-10 text-center text-2xl tabular-nums" aria-live="polite">{n}</b><button className="grid h-11 w-11 place-items-center rounded-xl bg-white/20" disabled={busy || solved} onClick={() => { setN(Math.min(10, n + 1)); setK(0) }} aria-label="Көбейту"><Plus /></button>рет</div><button className="btn btn-primary" disabled={busy || solved} onClick={go}><Play size={20} />Іске қосу</button></div></div>
}

function Bug({ action, onSolve, onMistake, solved }: ActivityProps<'bug'>) {
  const [at, setAt] = useState(-1), [ran, setRan] = useState(false), [bad, setBad] = useState<string[]>([])
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const play = async () => { setRan(false); for (let i = 0; i < action.lines.length; i++) { if (!alive.current) return; setAt(i); sfx('step'); await wait(700) } setAt(-1); setRan(true); sfx('crash') }
  const lines = solved ? action.fixed.map((text, i) => ({ id: `f${i}`, text })) : action.lines
  return <div className="mx-auto max-w-xl"><div className="grid gap-2.5">{lines.map((l, i) => <button key={l.id} disabled={solved || !ran || bad.includes(l.id)} onClick={() => { if (l.id === action.bug) onSolve(action.why); else { setBad([...bad, l.id]); onMistake() } }} className={`opt ${at === i ? '!border-lamp !bg-[#fff8e4]' : ''} ${solved ? 'opt-good' : bad.includes(l.id) ? 'opt-bad' : ''}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ice text-royal">{i + 1}</span>{l.text}</button>)}</div>
    <p role="status" className={`my-4 rounded-2xl px-4 py-3 text-center text-lg font-extrabold ${solved ? 'bg-good-soft text-good' : ran ? 'bg-warn-soft text-warn' : 'bg-ice text-mute'}`}>{solved ? action.result.good : ran ? `${action.result.bad}. Қате қадамды бас.` : 'Алдымен алгоритмді іске қосып көр.'}</p>
    {!solved && <button className="btn btn-primary w-full" disabled={at >= 0} onClick={play}><Play size={20} />{ran ? 'Қайта қосу' : 'Іске қосу'}</button>}</div>
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export const activities: Partial<Record<Action['kind'], (p: ActivityProps<any>) => ReactNode>> = {
  'object-lab': ObjectLab, choice: Choice, 'find-sprites': FindSprites, classify: Classify, costume: Costume, match: Match, zoom: Zoom, pixel: Pixel, compose: Compose, contrast: Contrast, order: Order, repeat: Repeat, bug: Bug, game: GameTask, point: PointTask, mix: Mix,
}
