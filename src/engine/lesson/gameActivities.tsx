import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Eye, Minus, Play, Plus, RotateCcw, Square } from 'lucide-react'
import { useApp } from '@/app/store'
import { sfx } from '@/engine/sfx'
import { BlockEditor } from '@/engine/game/BlockEditor'
import { makeScript, order, partial } from '@/engine/game/blocks'
import { dimsFor } from '@/engine/game/looks'
import { Player } from '@/engine/game/Player'
import { simulate } from '@/engine/game/runtime'
import { Axes, Look, Stage } from '@/engine/game/Stage'
import { type GameDoc, H, type Script, W } from '@/engine/game/types'
import { named, useAssets } from '@/engine/game/useAssets'
import { backgrounds } from '@/content/backgrounds'
import { B, game, On, sprite } from '@/content/build'
import type { ActivityProps } from './activities'
import type { GameCheck } from './types'

export const withScripts = (doc: GameDoc, id: string, scripts: Script[]): GameDoc => ({ ...doc, sprites: doc.sprites.map((s) => (s.id === id ? { ...s, scripts } : s)) })
export const runChecks = (doc: GameDoc, checks: GameCheck[], dims: ReturnType<typeof dimsFor>) => checks.map((c) => { try { return c.test(simulate(doc, dims, c), doc) } catch { return false } })

/* ── Блокпен бағдарламалау тапсырмасы ── */
export function GameTask({ action, solved, onSolve, onMistake }: ActivityProps<'game'>) {
  const { profile, settings } = useApp(), assets = useAssets(), dims = useMemo(() => dimsFor(assets), [assets])
  const base = useMemo(() => named(action.doc, assets), [action, assets]), seed = action.doc.sprites.find((s) => s.id === action.edit)!.scripts
  // Кіші жастағыларға оқиға блоктары дайын тұрады: олар тек ішін толтырады
  const first = useMemo(() => (!seed.length && !action.demo && profile?.age === '7-9' ? action.solution.map((s) => ({ ...makeScript(s.hat), s: s.s, n: s.n })) : seed), [action, seed, profile?.age])
  const [scripts, setScripts] = useState<Script[]>(first), [on, setOn] = useState(false), [res, setRes] = useState<boolean[] | null>(null), [active, setActive] = useState<string[]>([]), [step, setStep] = useState(action.demo ? 0 : -1)
  const [runDoc, setRunDoc] = useState<GameDoc | null>(null), wrap = useRef<HTMLDivElement>(null), [cur, setCur] = useState<{ x: number; y: number } | null>(null), timer = useRef(0)
  const extra = useMemo(() => action.solution.slice(seed.length), [action, seed]), seq = useMemo(() => order(extra), [extra]), demoing = step >= 0
  const doc = useMemo(() => withScripts(base, action.edit, scripts), [base, action.edit, scripts])
  useEffect(() => () => clearTimeout(timer.current), [])

  // Көрсетілім: әр блок үшін екі сәт – палитраға бару, содан кейін орнына қою
  useEffect(() => {
    if (!demoing) { setCur(null); return }
    const i = step >> 1, put = step % 2 === 1, last = step >= seq.length * 2
    const move = setTimeout(() => {
      const w = wrap.current?.getBoundingClientRect(), el = last ? null : wrap.current?.querySelector(put ? `[data-id="${seq[i].id}"]` : `[data-gadd="${seq[i].add}"]`), r = el?.getBoundingClientRect()
      if (w && r) setCur({ x: r.left - w.left + Math.min(60, r.width / 2), y: r.top - w.top + r.height / 2 })
    }, 30)
    const next = setTimeout(() => setStep(last ? -1 : step + 1), (last ? 1700 : put ? 900 : 1150) / settings.speed)
    return () => { clearTimeout(move); clearTimeout(next) }
  }, [step, demoing, seq, settings.speed])
  const shown = demoing ? [...seed, ...partial(extra, (step + 1) >> 1)] : scripts

  const edit = (s: Script[]) => { setScripts(s); setRes(null); if (on) { setOn(false); clearTimeout(timer.current) } }
  const go = () => {
    clearTimeout(timer.current); setStep(-1); setRunDoc({ ...doc }); setOn(true)
    if (solved) return
    const r = runChecks(doc, action.checks, dims); setRes(null)
    // Бала алдымен нәтижені көреді, сосын түсіндірме шығады
    timer.current = window.setTimeout(() => { setRes(r); const bad = r.indexOf(false); if (bad < 0) onSolve(); else onMistake(scripts.length ? action.checks[bad].hint : 'Бағдарлама бос. Сары оқиға блогынан баста.') }, 1500)
  }
  const sp = base.sprites.find((s) => s.id === action.edit)!
  return <div ref={wrap} className="relative grid items-start gap-4 lg:grid-cols-[minmax(300px,440px)_minmax(0,1fr)]">
    <div className="grid gap-3"><p className="rounded-[20px] bg-white px-4 py-3 text-lg font-bold">{action.goal}</p>
      {on && runDoc ? <Player doc={runDoc} assets={assets} volume={settings.sfx ? settings.volume : 0} axes={action.axes} direct onActive={setActive} /> : <div className="aspect-[4/3] overflow-hidden rounded-[20px]"><Stage doc={doc} assets={assets} axes={action.axes} sel={base.sprites.length > 1 ? action.edit : null} /></div>}
      <div className="flex flex-wrap gap-2">{on ? <button className="btn btn-soft flex-1" onClick={() => setOn(false)}><Square size={18} />Тоқтату</button> : <button className="btn btn-primary flex-1" data-testid="run" onClick={go}><Play size={20} />Іске қосу</button>}
        <button className="btn btn-soft !px-3.5" disabled={solved} onClick={() => { edit(first) }} aria-label="Басынан бастау" title="Басынан бастау"><RotateCcw size={19} /></button>
        {action.demo && <button className="btn btn-soft" onClick={() => { setOn(false); setStep(demoing ? -1 : 0) }}><Eye size={20} />{demoing ? 'Өзім жасаймын' : 'Көрсетші'}</button>}</div>
      <ul className="grid gap-1.5">{action.checks.map((c, i) => { const ok = solved || res?.[i]; return <li key={c.text} className={`flex items-center gap-2.5 rounded-2xl px-3 py-2 font-bold ${ok ? 'bg-good-soft text-good' : res ? 'bg-warn-soft text-warn' : 'bg-white'}`}><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${ok ? 'border-good bg-good text-white' : 'border-[#b9c7e8]'}`}>{ok && <Check size={15} strokeWidth={4} />}</span>{c.text}</li> })}</ul></div>
    <div className="min-w-0">{base.sprites.length > 1 && <p className="mb-2 flex items-center gap-2 font-extrabold"><svg viewBox="-50 -50 100 100" className="w-10 rounded-xl bg-[#cfe0fb]" aria-hidden><Look s={sp} assets={assets} /></svg>{sp.name} бағдарламасы</p>}
      <BlockEditor scripts={shown} onChange={edit} palette={action.palette} hatList={action.hats} sprites={base.sprites} self={action.edit} levels={base.bgs.length} running={active} locked={demoing} volume={settings.volume} glow={demoing && step % 2 === 0 ? seq[step >> 1]?.add : null} /></div>
    {demoing && cur && <svg viewBox="0 0 40 48" className="pointer-events-none absolute left-0 top-0 z-20 w-9 drop-shadow-lg" style={{ transform: `translate(${cur.x}px, ${cur.y}px)`, transition: 'transform .7s cubic-bezier(.4,0,.2,1)' }} aria-hidden><path d="M4 3l30 24-13 2 8 14-7 4-8-15-9 9z" fill="#fff" stroke="#10205C" strokeWidth="3.5" strokeLinejoin="round" /></svg>}
  </div>
}

/* ── Координата ── */
const fmt = (n: number) => `${Math.round(n)}`.replace('-', '−')
export function PointTask({ action, solved, onSolve, onMistake }: ActivityProps<'point'>) {
  const assets = useAssets(), [i, setI] = useState(0), [p, setP] = useState({ x: 0, y: 0 }), [hit, setHit] = useState<{ x: number; y: number }[]>([])
  const q = action.tasks[Math.min(i, action.tasks.length - 1)], tap = action.mode === 'tap'
  const doc = useMemo(() => game(action.bg, []), [action.bg])
  const test = (v: { x: number; y: number }) => {
    if (solved) return
    if (Math.hypot(v.x - q.x, v.y - q.y) <= (tap ? 24 : 1)) { sfx('crystal'); setHit([...hit, q]); if (i + 1 >= action.tasks.length) onSolve(); else { setI(i + 1); if (!tap) setP({ x: 0, y: 0 }) } return }
    const h = v.x * q.x < 0 ? (q.x > 0 ? 'x оң сан: нүкте ортадан оң жақта.' : 'x теріс сан: нүкте ортадан сол жақта.') : v.y * q.y < 0 ? (q.y > 0 ? 'y оң сан: нүкте ортадан жоғары.' : 'y теріс сан: нүкте ортадан төмен.') : Math.abs(v.x - q.x) > 24 ? 'y дұрыс сияқты. Енді x санын тексер.' : 'x дұрыс сияқты. Енді y санын тексер.'
    onMistake(tap ? `Сен x: ${fmt(v.x)}, y: ${fmt(v.y)} нүктесін бастың. ${h}` : `Кейіпкер кристалға жетпеді. ${h}`)
  }
  const click = (e: React.PointerEvent<HTMLDivElement>) => { if (!tap) return; const r = e.currentTarget.getBoundingClientRect(), v = { x: ((e.clientX - r.left) / r.width) * W * 2 - W, y: H - ((e.clientY - r.top) / r.height) * H * 2 }; setP(v); test(v) }
  const Step = (k: 'x' | 'y') => <div className="flex items-center gap-1.5 rounded-[20px] bg-white p-2 pl-4 text-xl font-extrabold">{k}:<button className="btn btn-soft !min-h-11 !px-3" disabled={solved} onClick={() => setP({ ...p, [k]: Math.max(k === 'x' ? -W : -H, p[k] - 20) })} aria-label={`${k} азайту`}><Minus size={18} /></button><b className="w-14 text-center tabular-nums" data-coord={k}>{fmt(p[k])}</b><button className="btn btn-soft !min-h-11 !px-3" disabled={solved} onClick={() => setP({ ...p, [k]: Math.min(k === 'x' ? W : H, p[k] + 20) })} aria-label={`${k} көбейту`}><Plus size={18} /></button></div>
  return <div className="mx-auto max-w-2xl"><h2 className="mb-3 text-center text-xl sm:text-2xl">{solved ? 'Барлық нүкте табылды!' : tap ? <>Мына нүктені бас: <b className="whitespace-nowrap text-royal">x: {fmt(q.x)}, y: {fmt(q.y)}</b></> : 'Кейіпкерді кристалға апар: x пен y мәнін өзгерт'}</h2><p className="mb-2 text-center font-bold text-mute">{hit.length} / {action.tasks.length}</p>
    <div className={`relative mx-auto aspect-[4/3] max-w-[min(100%,calc((100dvh-400px)*1.4))] min-w-[min(100%,320px)] touch-none overflow-hidden rounded-[22px] ${tap ? 'cursor-crosshair' : ''}`} onPointerDown={click} data-point><Stage doc={doc} assets={assets} label="Координаталар сахнасы"><Axes />
      {hit.map((h, k) => <g key={k} transform={`translate(${h.x} ${-h.y}) scale(.35)`}><Look s={{ look: 'crystal' }} assets={assets} /></g>)}
      {!tap && !solved && <g transform={`translate(${q.x} ${-q.y}) scale(.42)`}><Look s={{ look: 'crystal' }} assets={assets} /></g>}
      {!tap && <g style={{ transition: 'transform .3s' }} transform={`translate(${p.x} ${-p.y}) scale(.6)`}><Look s={{ look: 'hero' }} assets={assets} /></g>}
      {tap && hit.length + 1 > 0 && (p.x || p.y) ? <path d={`M${p.x - 7} ${-p.y - 7}l14 14m0-14l-14 14`} stroke="#C93A30" strokeWidth="4" strokeLinecap="round" /> : null}</Stage></div>
    {!tap && <div className="mt-4 flex flex-wrap items-center justify-center gap-3">{Step('x')}{Step('y')}<button className="btn btn-primary" disabled={solved} onClick={() => test(p)}><Check size={20} />Тексеру</button></div>}</div>
}

/* ── 1-күн: фон + спрайт + команда = шағын ойын ── */
const acts: { id: string; name: string; scripts: () => Script[] }[] = [
  { id: 'walk', name: 'Ары-бері жүр', scripts: () => [On.start(B.forever(B.step(3), B.bounce()))] }, { id: 'jump', name: 'Секір', scripts: () => [On.start(B.forever(B.repeat(8, B.y(9)), B.repeat(8, B.y(-9)), B.wait(0.3)))] },
  { id: 'fly', name: 'Аспанда қалықта', scripts: () => [On.start(B.forever(B.glide(1.4, 150, 90), B.glide(1.4, -150, 60), B.glide(1.4, 0, -60)))] }, { id: 'hide', name: 'Жасырынып ойна', scripts: () => [On.start(B.forever(B.hide(), B.wait(0.6), B.goto([-180, 180], [-90, 60]), B.show(), B.wait(0.9)))] },
]
const looks = [{ id: 'rabbit', name: 'Қоян' }, { id: 'penguin', name: 'Пингвин' }, { id: 'ship', name: 'Ғарыш кемесі' }, { id: 'ball', name: 'Доп' }]
export function Mix({ solved, onSolve }: ActivityProps<'mix'>) {
  const assets = useAssets(), [bg, setBg] = useState('field'), [look, setLook] = useState('rabbit'), [act, setAct] = useState('walk'), [doc, setDoc] = useState<GameDoc | null>(null), tried = useRef(new Set<string>()), [n, setN] = useState(0)
  const make = () => game(bg, [sprite('a', 'Спрайт', look, 0, -70, acts.find((a) => a.id === act)!.scripts())])
  const still = useMemo(() => game(bg, [sprite('a', 'Спрайт', look, 0, -70)]), [bg, look])
  const row = (title: string, list: { id: string; name: string }[], v: string, set: (s: string) => void) => <fieldset><legend className="mb-1.5 font-extrabold">{title}</legend><div className="flex flex-wrap gap-2">{list.map((x) => <button key={x.id} aria-pressed={v === x.id} onClick={() => { set(x.id); setDoc(null); sfx('tap') }} className={`min-h-11 rounded-2xl px-4 font-extrabold ${v === x.id ? 'bg-royal text-white' : 'bg-white'}`}>{x.name}</button>)}</div></fieldset>
  return <div className="mx-auto grid max-w-4xl items-center gap-5 md:grid-cols-2"><div>{doc ? <Player doc={doc} assets={assets} direct volume={0} /> : <div className="aspect-[4/3] overflow-hidden rounded-[20px]"><Stage doc={still} assets={assets} /></div>}</div>
    <div className="grid gap-4">{row('1. Фон', backgrounds.slice(0, 4).map((b) => ({ id: b.id, name: b.title })), bg, setBg)}{row('2. Спрайт', looks, look, setLook)}{row('3. Команда', acts, act, setAct)}
      <button className="btn btn-primary" onClick={() => { setDoc(make()); tried.current.add(`${bg}${look}${act}`); setN(tried.current.size); if (tried.current.size >= 2 && !solved) setTimeout(() => onSolve(), 1800) }}><Play size={20} />Іске қосу</button><p className="text-center font-bold text-mute">Екі түрлі ойын құрастыр: {Math.min(n, 2)} / 2</p></div></div>
}
