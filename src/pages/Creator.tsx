import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Eraser, Hand, Play, RotateCw, Save } from 'lucide-react'
import { db, newId } from '@/app/db'
import { useApp, useHero } from '@/app/store'
import type { CustomLevel, Project } from '@/app/types'
import type { Level } from '@/content/levels'
import type { Dir } from '@/engine/program/types'
import { checkMap, type MapProblem } from '@/engine/program/solve'
import { buildWorld, MAX_CRYSTALS } from '@/engine/program/world'
import { Arrow, Tile } from '@/engine/program/Board'
import { LevelPlay } from '@/engine/program/LevelPlay'
import { Empty, HeroImage, Loading } from '@/components/ui'
import { sfx } from '@/engine/sfx'
import { NeedHero } from './Lab'

const why: Record<Exclude<MapProblem, null>, string> = {
  'no-start': 'Кейіпкердің бастайтын орны жоқ. Кейіпкерді картаға қой.', 'no-finish': 'Мәре жоқ. Жалаушаны картаға қой.', 'too-many-crystals': `Кристалл тым көп. ${MAX_CRYSTALS}-ден асырма.`,
  'finish-unreachable': 'Мәреге апаратын жол жабық. Сары торкөздің айналасындағы бір кедергіні алып таста.', 'crystal-unreachable': 'Бір кристалға жету мүмкін емес. Белгіленген кристалдың жанынан жол аш.',
}
const things = [{ c: 'S', n: 'Кейіпкер' }, { c: 'F', n: 'Мәре' }, { c: '*', n: 'Кристалл' }, { c: 'T', n: 'Шырша' }, { c: 'O', n: 'Тас' }, { c: 'W', n: 'Мұз суы' }]
const blank = (c: number, r: number) => Array.from({ length: r }, () => '.'.repeat(c))
const put = (m: string[], x: number, y: number, c: string) => m.map((r, j) => [...r].map((v, i) => (i === x && j === y ? c : (c === 'S' || c === 'F') && v === c ? '.' : v)).join(''))
export const toLevel = (name: string, l: CustomLevel): Level => ({ id: 0, chapter: 7, title: name, goal: 'Өз деңгейіңе бағдарлама жаз.', learned: 'Деңгей авторы да, шешкен адам да – сенсің!', concept: 'route', map: l.map, dir: l.dir, blocks: ['forward', 'right', 'left', 'repeat'] })
const thumbOf = (l: CustomLevel) => { const s = 24, c = document.createElement('canvas'); c.width = l.cols * s; c.height = l.rows * s; const g = c.getContext('2d')!; l.map.forEach((r, y) => [...r].forEach((v, x) => { g.fillStyle = ({ T: '#1F9D6B', O: '#7C8DB8', W: '#3F7FC4', '*': '#39C6F4', F: '#E8483F', S: '#FFC93C' } as Record<string, string>)[v] ?? '#fff'; g.fillRect(x * s, y * s, s - 1, s - 1) })); return c.toDataURL() }

export function Creator() {
  const { id } = useParams(), nav = useNavigate(), img = useHero((s) => s.hero.sprite?.url)
  const [l, setL] = useState<CustomLevel>({ cols: 6, rows: 5, map: put(put(blank(6, 5), 0, 2, 'S'), 5, 2, 'F'), dir: 1, program: [], solved: false })
  const [name, setName] = useState('Менің деңгейім'), [tool, setTool] = useState('T'), [state, setState] = useState(id ? 'load' : 'ok'), [msg, setMsg] = useState<{ ok: boolean; t: string; cell?: { x: number; y: number } } | null>(null), [held, setHeld] = useState<{ x: number; y: number; c: string; px: number; py: number } | null>(null)
  const meta = useRef<Project | null>(null), svg = useRef<SVGSVGElement>(null), painting = useRef<string | null>(null)
  useEffect(() => { if (!id || meta.current?.id === id) return; db.get(id).then((p) => { if (p?.data.kind !== 'level') return setState('none'); meta.current = p; setL(p.data.level); setName(p.name); setState('ok') }).catch(() => setState('none')) }, [id])
  const edit = (map: string[], dir = l.dir) => { setL({ ...l, map, dir, solved: false, program: l.program }); setMsg(null) }
  const size = (cols: number, rows: number) => { setL({ ...l, cols, rows, solved: false, map: Array.from({ length: rows }, (_, y) => (l.map[y] ?? '').slice(0, cols).padEnd(cols, '.')) }); setMsg(null) }
  const at = (e: React.PointerEvent) => { const m = svg.current!.getScreenCTM()!.inverse(), px = e.clientX * m.a + m.e, py = e.clientY * m.d + m.f; return { x: Math.floor(px / 100), y: Math.floor(py / 100), px, py } }
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < l.cols && y < l.rows
  const down = (e: React.PointerEvent) => {
    const p = at(e); if (!inside(p.x, p.y)) return
    const c = l.map[p.y][p.x]; svg.current!.setPointerCapture(e.pointerId)
    if (tool === 'move' || (c !== '.' && tool !== 'erase' && c === tool && 'SF'.includes(c))) { if (c !== '.') setHeld({ ...p, c }); return }
    const v = tool === 'erase' || c === tool ? '.' : tool
    edit(put(l.map, p.x, p.y, v)); sfx('place'); painting.current = 'SF'.includes(v) ? null : v
  }
  const mv = (e: React.PointerEvent) => { const p = at(e); if (held) return setHeld({ ...held, px: p.px, py: p.py }); if (painting.current && inside(p.x, p.y) && l.map[p.y][p.x] !== painting.current && !'SF'.includes(l.map[p.y][p.x])) edit(put(l.map, p.x, p.y, painting.current)) }
  const up = (e: React.PointerEvent) => { painting.current = null; if (!held) return; const p = at(e); if (p.x === held.x && p.y === held.y) { if (held.c === 'S') edit(l.map, ((l.dir + 1) % 4) as Dir) } else if (inside(p.x, p.y)) { edit(put(put(l.map, held.x, held.y, '.'), p.x, p.y, held.c)); sfx('place') } setHeld(null) }
  const check = () => { const r = checkMap(buildWorld(l)); const m = r.problem ? { ok: false, t: why[r.problem], cell: r.cell } : { ok: true, t: `Картаны өтуге болады! Ең қысқа жолы – ${r.steps} команда.` }; setMsg(m); sfx(r.problem ? 'retry' : 'good'); return !r.problem }
  const save = async (then?: 'play') => {
    if (then && !check()) return
    const now = Date.now(), pid = meta.current?.id ?? newId(), p: Project = { id: pid, name: name.trim() || 'Атаусыз деңгей', createdAt: meta.current?.createdAt ?? now, updatedAt: now, thumb: thumbOf(l), data: { kind: 'level', level: l } }
    try { await db.put(p); meta.current = p; if (then) nav(`/creator/${pid}/play`); else { setMsg({ ok: true, t: 'Деңгейің сақталды.' }); if (!id) nav(`/creator/${pid}`, { replace: true }) } } catch { setMsg({ ok: false, t: 'Сақталмады. Браузерде орын жетпеуі мүмкін.' }) }
  }
  if (state === 'load') return <Loading />
  if (state === 'none') return <div className="page"><Empty pic="mountain" title="Деңгей табылмады" text="Ол өшірілген болуы мүмкін." /></div>
  const cx = l.map.reduce((a, r) => a + [...r].filter((c) => c === '*').length, 0)
  const item = (c: string, n: string, children: React.ReactNode) => <button key={c} aria-pressed={tool === c} data-place={c} onClick={() => { setTool(c); sfx('tap') }} className={`flex flex-col items-center rounded-2xl border-2 p-1.5 text-[12.5px] font-semibold tracking-tight ${tool === c ? 'border-royal bg-ice' : 'border-transparent hover:bg-ice'}`}><span className="grid h-14 w-14 place-items-center">{children}</span>{n}</button>
  return <div className="min-h-dvh bg-page"><header className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => nav('/lab')} aria-label="Зертханаға оралу"><ArrowLeft /></button><input className="field !min-h-11 !w-auto min-w-0 flex-1 sm:max-w-xs" value={name} maxLength={30} aria-label="Деңгей аты" onChange={(e) => setName(e.target.value)} /><div className="ml-auto flex flex-wrap gap-2"><button className="btn btn-soft !min-h-11" onClick={check}><Check size={20} />Тексеру</button><button className="btn btn-soft !min-h-11" onClick={() => void save()}><Save size={20} />Сақтау</button><button className="btn btn-primary !min-h-11" onClick={() => void save('play')}><Play size={20} />Бағдарлама жазу</button></div></header>
    <main className="mx-auto grid max-w-[1200px] gap-4 p-4 pb-24 lg:grid-cols-[276px_minmax(0,1fr)]"><section className="grid content-start gap-4 card p-4"><div><h2 className="mb-2 text-lg">Картаға қой</h2><div className="grid grid-cols-3 gap-1 sm:grid-cols-8 lg:grid-cols-3">{things.map((t) => item(t.c, t.n, t.c === 'S' ? (img ? <HeroImage className="h-12 w-12" /> : '?') : <svg viewBox="0 0 100 100" className="w-12" aria-hidden>{t.c === 'W' && <rect x="8" y="8" width="84" height="84" rx="16" fill="#3F7FC4" />}<Tile c={t.c} v={0} /></svg>))}{item('move', 'Жылжыту', <Hand size={30} />)}{item('erase', 'Өшіру', <Eraser size={30} />)}</div></div>
      <button className="btn btn-soft" onClick={() => edit(l.map, ((l.dir + 1) % 4) as Dir)}><RotateCw size={20} />Кейіпкерді бұру</button>
      {([['Ені', l.cols, 3, 10, (v: number) => size(v, l.rows)], ['Биіктігі', l.rows, 3, 8, (v: number) => size(l.cols, v)]] as const).map(([n, v, a, b, f]) => <label key={n} className="block font-bold">{n}: {v}<input type="range" min={a} max={b} value={v} onChange={(e) => f(+e.target.value)} className="h-8 w-full accent-royal" /></label>)}<p className="text-sm font-bold text-mute">Кристалл: {cx} / {MAX_CRYSTALS}</p></section>
      <section><div className="card p-3"><svg ref={svg} viewBox={`-6 -6 ${l.cols * 100 + 12} ${l.rows * 100 + 12}`} className="mx-auto max-h-[68dvh] w-full touch-none select-none" onPointerDown={down} onPointerMove={mv} onPointerUp={up} role="application" aria-label={`Деңгей картасы, ${l.cols}×${l.rows}`} data-testid="editor-map">
        <rect x="-6" y="-6" width={l.cols * 100 + 12} height={l.rows * 100 + 12} rx="22" fill="#A9C8F5" />{l.map.flatMap((r, y) => [...r].map((c, x) => <g key={`${x}-${y}`} transform={`translate(${x * 100} ${y * 100})`}><rect x="2" y="2" width="96" height="96" rx="15" fill={c === 'W' ? '#3F7FC4' : (x + y) % 2 ? '#F1F6FF' : '#fff'} />{!(held && held.x === x && held.y === y) && (c === 'S' ? <><Arrow dir={l.dir} />{img && <image href={img} x="12" y="8" width="76" height="80" />}</> : <Tile c={c} v={x * 3 + y * 5} />)}</g>))}
        {msg?.cell && <rect x={msg.cell.x * 100 + 4} y={msg.cell.y * 100 + 4} width="92" height="92" rx="16" fill="#FFC93C" fillOpacity=".4" stroke="#FFB300" strokeWidth="8" />}
        {held && <g transform={`translate(${held.px - 50} ${held.py - 50})`} opacity=".85" pointerEvents="none">{held.c === 'S' ? <><Arrow dir={l.dir} />{img && <image href={img} x="12" y="8" width="76" height="80" />}</> : <Tile c={held.c} v={0} />}</g>}</svg></div>
        <p role="status" className={`mt-3 rounded-2xl px-4 py-3 text-center font-bold ${!msg ? 'bg-white text-mute' : msg.ok ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>{msg?.t ?? 'Затты таңдап, торкөзді бас. Кейіпкерді бассаң, бағыты өзгереді.'}</p></section></main></div>
}
export function PlayCustom() {
  const { id = '' } = useParams(), [p, setP] = useState<Project | null | undefined>(undefined), solve = useApp((s) => s.solveCustom), hero = useHero()
  useEffect(() => { db.get(id).then((x) => setP(x ?? null)).catch(() => setP(null)) }, [id])
  const live = useRef(p); live.current = p
  const level = useMemo(() => (p?.data.kind === 'level' ? toLevel(p.name, p.data.level) : null), [p?.id]) // eslint-disable-line
  if (p === undefined || !hero.loaded) return <Loading />
  if (!hero.hero.ready) return <NeedHero />
  if (!p || p.data.kind !== 'level' || !level) return <div className="page"><Empty pic="mountain" title="Деңгей табылмады" text="Ол өшірілген болуы мүмкін." /></div>
  const upd = (x: Partial<CustomLevel>) => { const c = live.current; if (c?.data.kind !== 'level') return; const n: Project = { ...c, updatedAt: Date.now(), data: { kind: 'level', level: { ...c.data.level, ...x } } }; live.current = n; void db.put(n).catch(() => {}) }
  return <LevelPlay level={level} initial={p.data.level.program.length ? p.data.level.program : null} onProgram={(program) => upd({ program })} onFail={() => {}} onWin={() => { const c = live.current; if (c?.data.kind === 'level' && !c.data.level.solved) { upd({ solved: true }); solve() } }} backTo={`/creator/${id}`} backLabel="Картаны өзгерту" next={{ label: 'Жобаларымды көру', to: '/projects' }} intro="Бұл карта – сенікі. Енді оған бағдарлама жаз." />
}
