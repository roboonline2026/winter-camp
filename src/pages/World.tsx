import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Eye, X } from 'lucide-react'
import { useStore } from 'zustand'
import { db, newId } from '@/app/db'
import { useApp } from '@/app/store'
import { backgrounds } from '@/content/backgrounds'
import { game, hero } from '@/content/build'
import { DrawBoard } from '@/engine/drawing/DrawBoard'
import { bbox, type DNode, docSvg, rc } from '@/engine/drawing/nodes'
import { FRAME } from '@/content/backgrounds'
import { allColors } from '@/engine/drawing/rules'
import { createEditor } from '@/engine/drawing/store'
import { bgThumb } from '@/engine/game/export'
import { Stage } from '@/engine/game/Stage'
import { useAssets } from '@/engine/game/useAssets'
import { Confirm, Empty, Loading, Modal } from '@/components/ui'
import { sfx } from '@/engine/sfx'

const wide = (n: DNode) => { const b = bbox(n); return b.x <= 25 && b.x + b.w >= 575 ? b : null }
const count = (ns: DNode[]): number => ns.reduce((s, n) => s + (n.type === 'group' ? count(n.children ?? []) : 1), 0)
export const worldChecks: { text: string; how: string; test: (ns: DNode[]) => boolean }[] = [
  { text: 'Аспан бүкіл енін жауып тұр', how: 'Төртбұрыш құралымен сол жақ жоғарғы бұрыштан оң шетіне дейін сүйре.', test: (ns) => ns.some((n) => { const b = wide(n); return !!b && b.y <= 95 && b.y + b.h >= 250 }) },
  { text: 'Кейіпкер тұратын жер бар', how: 'Төменгі жағына ені бойынша қар, мұз не шөп сал. Ол сахнаның түбіне дейін жетсін.', test: (ns) => ns.some((n) => { const b = wide(n); return !!b && b.y >= 220 && b.y + b.h >= 510 }) },
  { text: 'Кемінде сегіз пішін бар', how: 'Алысқа тау, жақынға шырша не үй қос. Көшіру батырмасы уақытты үнемдейді.', test: (ns) => count(ns) >= 8 },
  { text: 'Кемінде төрт түс бар', how: 'Алыстағы заттар бозғылт, жақындағысы қоюырақ болсын.', test: (ns) => allColors(ns).length >= 4 },
]
const skies = [{ n: 'Таң', c: '#BFDCFF' }, { n: 'Кеш', c: '#F7B58A' }, { n: 'Түн', c: '#14225F' }, { n: 'Солтүстік шұғыла', c: '#1C5A6B' }]

/** Өз фонын салу. /world – сабақтағы басты әлем, /world/new – ойынға қосымша фон */
export default function World() {
  const { id: param } = useParams(), nav = useNavigate(), assets = useAssets(), { completeActivity, activities } = useApp(), main = !param || param === 'my-world'
  const id = useMemo(() => (main ? 'my-world' : param === 'new' ? newId() : param!), [param, main])
  const editor = useMemo(() => createEditor(), []), nodes = useStore(editor, (s) => s.nodes)
  const [name, setName] = useState(main ? 'Менің әлемім' : 'Жаңа фон'), [state, setState] = useState<'load' | 'ok' | 'none'>('load'), [note, setNote] = useState(''), [look, setLook] = useState(false), [ask, setAsk] = useState(false), [msg, setMsg] = useState('')
  const saved = useRef(nodes), made = useRef(0), nm = useRef(name), timer = useRef(0); nm.current = name
  useEffect(() => { db.get(id).then((p) => { if (p?.data.kind === 'background') { editor.getState().load(p.data.nodes); saved.current = p.data.nodes; made.current = p.createdAt; setName(p.name) } else if (!main && param !== 'new') return setState('none'); setState('ok') }).catch(() => setState('ok')) }, [id, main, param, editor])
  const save = useCallback(async () => {
    clearTimeout(timer.current)
    const ns = editor.getState().nodes; if (!ns.length) return
    try { const now = Date.now(); made.current ||= now; await db.put({ id, name: nm.current.trim() || 'Фон', createdAt: made.current, updatedAt: now, thumb: await bgThumb({ nodes: ns }), data: { kind: 'background', nodes: ns } }); saved.current = ns; setNote('Сақталды') } catch { setNote('Сақталмады. Браузерде орын жетпеуі мүмкін.') }
  }, [editor, id])
  useEffect(() => { if (state !== 'ok' || nodes === saved.current) return; setNote(''); setMsg(''); timer.current = window.setTimeout(() => void save(), 900); return () => clearTimeout(timer.current) }, [nodes, state, save])
  useEffect(() => () => { if (editor.getState().nodes !== saved.current) void save() }, [editor, save])
  if (state === 'load') return <Loading text="Фон ашылып жатыр…" />
  if (state === 'none') return <div className="page"><Empty pic="mountain" title="Бұл фон табылмады" text="Ол өшірілген болуы мүмкін."><button className="btn btn-primary" onClick={() => nav('/projects')}>Жобаларыма оралу</button></Empty></div>
  const ok = worldChecks.map((c) => c.test(nodes)), all = ok.every(Boolean)
  const exit = async () => { await save(); if (main) nav('/home'); else nav(-1) }
  const finish = async () => {
    const bad = ok.indexOf(false); if (main && bad >= 0) { setMsg(worldChecks[bad].how); sfx('retry'); return }
    await save(); if (!main) return nav(-1)
    completeActivity('world', { xp: 50, crystals: 4 }); sfx('win'); nav('/home')
  }
  return <div className="min-h-dvh bg-page"><header className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => void exit()} aria-label="Шығу">{main ? <X /> : <ArrowLeft />}</button><input className="field !min-h-11 !w-auto min-w-0 flex-1 sm:max-w-xs" value={name} maxLength={30} aria-label="Фон аты" onChange={(e) => setName(e.target.value)} onBlur={() => void save()} /><span role="status" className="min-w-20 text-sm font-bold text-mute">{note}</span>
    <div className="ml-auto flex gap-2"><button className="btn btn-soft !min-h-11" onClick={() => setLook(true)}><Eye size={20} /><span className="hidden sm:inline">Сахнада көру</span></button><button className={`btn !min-h-11 ${all || !main ? 'btn-primary' : 'btn-soft'}`} data-testid="world-done" onClick={() => void finish()}>{main ? (activities.world?.done ? 'Әрі қарай' : 'Әлемім дайын') : 'Дайын'}<ArrowRight size={20} /></button></div></header>
    <main className="mx-auto max-w-[1280px] p-3 pb-24 sm:p-5 lg:[--board-chrome:360px]">
      <div className="mb-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]"><ul className="flex flex-wrap gap-2">{worldChecks.map((c, i) => <li key={c.text} className={`flex items-center gap-2 rounded-2xl px-3 py-1.5 text-[15px] font-bold ${ok[i] ? 'bg-good-soft text-good' : 'bg-white'}`}><span className={`grid h-5 w-5 place-items-center rounded-full border-2 ${ok[i] ? 'border-good bg-good text-white' : 'border-[#b9c7e8]'}`}>{ok[i] && <Check size={13} strokeWidth={4} />}</span>{c.text}</li>)}</ul>
        <div className="flex flex-wrap items-center gap-2 font-bold">Аспаннан баста:{skies.map((s) => <button key={s.n} title={s.n} aria-label={`${s.n} аспаны`} onClick={() => { const e = editor.getState(), sky = rc(0, 60, 600, 480, s.c), old = nodes.find((n) => { const b = wide(n); return b && b.y <= 95 && b.h > 300 }); if (old) e.paint([300, 90], s.c); else { e.add(sky); e.set({ sel: [sky.id] }); e.layer('back'); e.set({ sel: [] }) } }} className="h-10 w-10 rounded-full border-2 border-white shadow" style={{ background: s.c }} />)}</div></div>
      {msg && <p role="status" className="mb-3 rounded-2xl bg-warn-soft px-4 py-3 text-lg font-bold text-warn">{msg}</p>}
      <DrawBoard editor={editor} stage />
      <section className="mt-5"><h2 className="mb-2 text-xl">Идея іздесең, мына әлемдерге қара</h2><ul className="flex gap-3 overflow-x-auto pb-2">{backgrounds.map((b) => <li key={b.id} className="shrink-0 text-center text-sm font-bold"><span className="block h-28 w-[150px] overflow-hidden rounded-2xl [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: docSvg(b.nodes, 150, FRAME) }} />{b.title}</li>)}</ul>{nodes.length > 0 && <button className="btn btn-ghost mt-2 !px-0" onClick={() => setAsk(true)}>Қағазды тазалау</button>}</section></main>
    <Modal open={look} onClose={() => setLook(false)} title="Сахнадағы көрінісі" wide><div className="overflow-hidden rounded-card"><Stage doc={{ ...game('field', [hero(0, -80)]), bgs: [{ nodes }] }} assets={assets} /></div><p className="mt-3 font-bold text-mute">Кейіпкерің анық көріне ме? Көрінбесе, артындағы түсті ашығырақ не қоюырақ қыл.</p></Modal>
    <Confirm open={ask} onClose={() => setAsk(false)} title="Қағазды тазалаймыз ба?" text="Салғаныңның бәрі кетеді. Қателессең, «Қайтару» батырмасы көмектеседі." yes="Иә, тазалау" onYes={() => { const e = editor.getState(); e.set({ sel: e.nodes.map((n) => n.id) }); e.removeSel() }} /></div>
}
