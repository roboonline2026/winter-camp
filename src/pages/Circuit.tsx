import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Cable, Check, ChevronDown, Code2, Eye, Flag, List, Minus, Plus, Power, RotateCcw, X } from 'lucide-react'
import { useApp, useHero } from '@/app/store'
import { Celebrate, Modal } from '@/components/ui'
import { CORE, labs, type Lab } from '@/content/day5/labs'
import { wholeTemplate } from '@/content/art'
import { docSvg } from '@/engine/drawing/nodes'
import { pinName, unoPins } from '@/engine/circuit/pins'
import { loadKit } from '@/engine/circuit/models'
import { createScene, needs, type SceneApi } from '@/engine/circuit/scene'
import { code, heroAt, idle, judge, OPEN_FOR, output, start as first, status, type Seen } from '@/engine/circuit/sim'
import type { Cfg, Env, Out, WireSpec } from '@/engine/circuit/types'
import { embedded } from '@/app/camp'
import { buzz, sfx } from '@/engine/sfx'

const guest = () => `data:image/svg+xml,${encodeURIComponent(docSvg(wholeTemplate('penguin'), 600))}`
const real = (id: string) => (id.startsWith('rail.') ? 'Қызыл жолақ' : pinName(id))
export default function Circuit() {
  const { activities, completeActivity } = useApp(), { loaded } = useHero(), nav = useNavigate(), done = activities.circuit?.doneSteps ?? [], core = labs.slice(0, CORE).every((l) => done.includes(l.id)), closed = !!activities.circuit?.done
  const [i, setI] = useState(() => { const k = labs.findIndex((l) => !done.includes(l.id)); return k < 0 ? 0 : k }), [menu, setMenu] = useState(false), lab = labs[i], ready = labs.filter((l) => done.includes(l.id)).length
  // Негізгі төрт жоба біткенде күн аяқталды деп саналады, қалғаны – қалауынша
  useEffect(() => { if (core && !closed) completeActivity('circuit', { xp: 40, crystals: 5 }) }, [core, closed, completeActivity])
  // Сабақ беті (src/pages/Lesson.tsx) керек жобаны өзі ашады
  useEffect(() => { window.labGo = (id) => setI(labs.findIndex((l) => l.id === id)); return () => { delete window.labGo } }, [])
  const open = (k: number) => k < CORE ? k === 0 || done.includes(labs[k].id) || done.includes(labs[k - 1].id) : core
  const rest = [...labs.keys()].map((k) => (i + 1 + k) % labs.length).find((k) => k !== i && open(k) && !done.includes(labs[k].id))
  const list = (from: number, to: number) => <ul className="grid gap-2 sm:grid-cols-2">{labs.slice(from, to).map((m, q) => { const k = from + q, ok = done.includes(m.id), can = open(k); return <li key={m.id}><button data-lab={m.id} disabled={!can} aria-current={k === i} onClick={() => { setI(k); setMenu(false) }} className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left ${k === i ? 'border-lamp bg-[#fffaf0]' : 'border-transparent bg-ice'} disabled:opacity-50`}><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-extrabold ${ok ? 'bg-good text-white' : 'bg-white text-royal'}`}>{ok ? <Check size={20} strokeWidth={3.4} aria-label="Орындалды" /> : k + 1}</span><span><b className="block leading-tight">{m.title}</b><span className="text-sm text-mute">{m.short}</span></span></button></li> })}</ul>
  return <div className="min-h-dvh bg-page"><header className="flex items-center gap-2 bg-white px-3 py-2 sm:gap-3 sm:px-5"><button className="icon-btn embed-hide" onClick={() => nav('/home')} aria-label="Шығу"><X /></button><h1 className="min-w-0 flex-1 text-base leading-tight sm:text-2xl">{lab.title}</h1>
    <button className="btn btn-soft !min-h-11 !px-3.5" data-testid="menu" onClick={() => setMenu(true)}>Жобалар <b className="tabular-nums">{ready}/{labs.length}</b><ChevronDown size={18} /></button></header>
    <Modal open={menu} onClose={() => setMenu(false)} title="Жобалар" wide><h3 className="mb-2 text-lg">Алдымен осы үшеуі</h3>{list(0, CORE)}<h3 className="mb-1 mt-5 text-lg">Қосымша жобалар</h3><p className="mb-2 text-mute">{core ? 'Кез келгенін таңда, реті маңызды емес.' : 'Алғашқы үш жобадан кейін ашылады.'}</p>{list(CORE, labs.length)}</Modal>
    {loaded && <Bench key={lab.id} lab={lab} onNext={embedded || rest === undefined ? null : () => setI(rest)} onEnd={core && !embedded ? () => nav('/finale') : null} />}</div>
}
function Bench({ lab, onNext, onEnd }: { lab: Lab; onNext: (() => void) | null; onEnd: (() => void) | null }) {
  const { activities, completeStep, mistake, settings } = useApp(), { hero } = useHero(), was = !!activities.circuit?.doneSteps.includes(lab.id)
  const [plugged, setPlugged] = useState<Record<string, string>>({}), [pick, setPick] = useState<string | null>(null), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null), [power, setPower] = useState(false), [cfg, setCfg] = useState<Cfg>(first), [x, setX] = useState(lab.input?.start ?? 0), [pressed, setPressed] = useState<number | null>(null), [count, setCount] = useState(0), [wait, setWait] = useState(3), [round, setRound] = useState(0), [t, setT] = useState(0), [win, setWin] = useState(false), [src, setSrc] = useState(false), [asList, setAsList] = useState(() => matchMedia('(max-width: 640px)').matches), [flat, setFlat] = useState(false), [busy, setBusy] = useState(true)
  const host = useRef<HTMLDivElement>(null), api = useRef<SceneApi | null>(null), labels = useRef<HTMLDivElement>(null), t0 = useRef(0), seen = useRef<Seen>(new Set()), told = useRef(false), live = useRef<{ plugged: Record<string, string>; power: boolean; x: number; out: Out }>({ x: 0, plugged: {}, power: false, out: idle })
  const left = lab.wires.filter((w) => !plugged[w.id]), wired = !left.length, cur = lab.wires.find((w) => w.id === pick) ?? null
  const used = useMemo(() => new Set([...lab.ready.map((w) => w.to[0]), ...Object.values(plugged)]), [lab, plugged])
  const targets = useMemo(() => [...unoPins.filter((p) => p.id !== 'NC').map((p) => p.id), ...(lab.parts.includes('rail') ? ['rail.1', 'rail.2', 'rail.3', 'rail.4'] : [])], [lab])

  useEffect(() => {
    let a: SceneApi | null = null, off = false
    loadKit(needs(lab.id, lab.parts)).then((kit) => {
      if (off) return
      a = createScene(kit, host.current!, lab.id, lab.parts, hero.sprite?.url ?? guest(), settings.reducedMotion); a.setPower(false)
      const s = live.current; a.setWires([...lab.ready, ...lab.wires.filter((q) => s.plugged[q.id]).map((q) => ({ ...q, to: [s.plugged[q.id]] }))]); a.setPower(s.power); a.setX(live.current.x); if (s.power) a.setOut(s.out)
      a.onFrame(() => labels.current?.querySelectorAll<HTMLElement>('[data-at]').forEach((n) => { const p = a!.screen(n.dataset.at!); n.style.display = p ? '' : 'none'; if (p) n.style.transform = `translate(${p[0]}px,${p[1]}px)` }))
      api.current = a; setBusy(false)
    }).catch((e) => { if (off) return; console.warn('3D ашылмады', e); setFlat(true); setAsList(true); setBusy(false) })
    return () => { off = true; a?.dispose(); api.current = null }
  }, [lab, hero.sprite?.url, settings.reducedMotion])

  const choose = useCallback((id: string | null) => { setPick(id); setNote(null); api.current?.view(id ? 'uno' : 'all'); if (id) sfx('tap') }, [])
  const connect = (w: WireSpec, pin: string) => {
    if (w.to.includes(pin) && !used.has(pin)) {
      const all = { ...plugged, [w.id]: pin }; setPlugged(all); setPick(null); sfx('place'); setNote({ ok: true, text: w.why })
      api.current?.setWires([...lab.ready, ...lab.wires.filter((q) => all[q.id]).map((q) => ({ ...q, to: [all[q.id]] }))], w.id); setTimeout(() => api.current?.view('all'), settings.reducedMotion ? 0 : 700)
      return
    }
    mistake('circuit'); sfx('retry')
    const goal = w.to[0].startsWith('rail') ? 'қызыл жолақтың бос тесігі' : `${pinName(w.to[0])} аяғы`
    setNote({ ok: false, text: used.has(pin) ? `Бұл жер бос емес. Керегі: ${goal}.` : `Бұл – ${real(pin)}. Керегі: ${goal}. ${w.why}` })
  }
  const down = useRef<[number, number]>([0, 0])
  const tap = (e: React.PointerEvent) => {
    if (Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]) > 8 || !api.current) return
    const b = host.current!.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top
    if (cur) { const id = api.current.near(x, y, targets, 30); if (id) connect(cur, id) }
    else if (!wired) { const id = api.current.near(x, y, left.map((w) => w.from), 38); if (id) choose(left.find((w) => w.from === id)!.id) }
  }
  // Қуат қосулы кезде бағдарлама айнала береді
  useEffect(() => { if (!power) return; t0.current = performance.now(); setT(0); setWait(2 + Math.random() * 3); const h = setInterval(() => setT((performance.now() - t0.current) / 1000), lab.id === 'melody' || lab.id === 'reaction' ? 40 : 80); return () => clearInterval(h) }, [power, cfg, round, lab.id])
  const env = useMemo<Env>(() => ({ t, press: pressed, count, x, wait }), [t, pressed, count, x, wait])
  const out = useMemo(() => (power ? output(lab.id, cfg, env) : idle), [power, lab.id, cfg, env]), look = JSON.stringify(out)
  live.current = { plugged, power, out, x }
  useEffect(() => { const a = api.current; if (!a) return; a.setPower(power); a.setOut(live.current.out) }, [power, look])
  useEffect(() => { buzz(out.tone) }, [out.tone]); useEffect(() => () => buzz(0), [])
  useEffect(() => { api.current?.setX(x) }, [x])
  const [hx, hz] = heroAt(lab.id, cfg, power ? env : { ...env, press: null, x: Math.max(x, 30) }); useEffect(() => { api.current?.setHero([hx, hz]) }, [hx, hz, busy])
  const good = useCallback(() => { if (told.current) return; told.current = true; setWin(true); setNote({ ok: true, text: lab.won }); sfx('win'); completeStep('circuit', lab.id, labs.indexOf(lab) + 1, { xp: 25, crystals: 3 }) }, [lab, completeStep])
  useEffect(() => {
    if (!power || win) return
    const r = judge(lab.id, cfg, env, seen.current)
    if (r === true) good(); else if (r) setNote((n) => (n?.text === r ? n : { ok: false, text: r }))
  }, [power, win, cfg, env, lab.id, good])
  const tune = (p: Partial<Cfg>) => { setCfg({ ...cfg, ...p }); setPressed(null); setCount(0); seen.current = new Set(); if (!win) setNote(null) }
  const press = () => { if (!power || !wired) return; const n = (performance.now() - t0.current) / 1000; setT(n); setPressed(n); setCount((c) => c + 1); if (lab.id !== 'bell') sfx('tap'); api.current?.setPressed(true); setTimeout(() => api.current?.setPressed(false), 250) }
  const again = () => { setPressed(null); setRound(round + 1); if (!win) setNote(null) }
  const reset = () => { setPlugged({}); setPower(false); setPick(null); setNote(null); setWin(false); told.current = false; setPressed(null); setCount(0); seen.current = new Set(); setCfg(first); setX(lab.input?.start ?? 0); api.current?.setWires(lab.ready); api.current?.view('all') }
  useEffect(() => { window.labFacts = () => ({ backdrop: 0, sprites: [], circuit: { lab: lab.id, wires: Object.keys(plugged), wired, power, cfg, done: win } }); return () => { delete window.labFacts } }, [lab.id, plugged, wired, power, cfg, win])
  const say = power ? status(lab.id, cfg, env) : '', over = lab.id === 'reaction' && pressed !== null, held = pressed !== null && t - pressed < (lab.id === 'door' ? OPEN_FOR : lab.id === 'crossing' ? 1 + cfg.walk : lab.id === 'alarm' ? 2.4 : 0)
  const stage = !wired ? 0 : !power ? 1 : 2
  return <main className="mx-auto grid max-w-[1400px] items-start gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.75fr)_minmax(320px,1fr)]">{win && <Celebrate />}
    <section className="sticky top-2 z-10 overflow-hidden rounded-card bg-[#e6ebf3] shadow-[0_0_0_8px_#edf2fc] lg:static lg:shadow-none"><div className="relative"><div ref={host} className={`h-[38dvh] min-h-[270px] lg:h-[calc(100dvh-98px)] ${cur ? 'cursor-crosshair' : 'cursor-grab'} ${flat ? 'hidden' : ''}`} onPointerDown={(e) => { down.current = [e.clientX, e.clientY] }} onPointerUp={tap} role="img" aria-label={`${lab.title}: үш өлшемді зертхана`} data-testid="lab3d" />
      {busy && <p className="absolute inset-0 grid place-items-center text-lg font-bold text-mute" role="status">Бөлшектер дайындалып жатыр…</p>}
      {flat && <p className="p-8 text-lg font-bold">Бұл құрылғы 3D көрсете алмайды. Тапсырманы жанындағы тізіммен орындай бер.</p>}
      <div ref={labels} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>{!busy && !wired && !cur && left.map((w) => <span key={w.id} data-at={w.from} data-pin={w.from} className="absolute left-0 top-0"><i className="absolute -left-[15px] -top-[15px] block h-[30px] w-[30px] animate-pulse rounded-full border-4 border-lamp bg-lamp/30" /></span>)}
        {!busy && cur && targets.filter((p) => !used.has(p)).map((p) => <span key={p} data-at={p} data-pin={p} className="absolute left-0 top-0"><i className="absolute -left-[7px] -top-[7px] block h-3.5 w-3.5 rounded-full border-2 border-white bg-royal/70" /></span>)}</div>
      {!flat && <div className="absolute bottom-3 left-3 flex gap-2"><button className="btn !min-h-11 bg-white !px-3.5 text-royal shadow" onClick={() => api.current?.view('all')}><Eye size={19} />Бәрі</button><button className="btn !min-h-11 bg-white !px-3.5 text-royal shadow" onClick={() => api.current?.view('uno')}>UNO</button></div>}
      {say && <p className="absolute right-3 top-3 rounded-xl bg-navy px-4 py-2 font-extrabold text-white" data-testid="state">{say}</p>}</div></section>
    <section className="grid gap-3"><div className="card p-4 sm:p-5"><p className="text-lg font-bold">{lab.story}</p>
      <ol className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-extrabold">{['Жалға', 'Қуат бер', 'Сына'].map((x, k) => <li key={x} aria-current={k === stage} className={`rounded-xl py-2 ${k < stage || win ? 'bg-good-soft text-good' : k === stage ? 'bg-lamp' : 'bg-ice text-mute'}`}>{x}</li>)}</ol></div>
      {stage === 0 && <div className="card p-4 sm:p-5"><h2 className="text-xl">{cur ? cur.name : 'Сымды қайдан бастаймыз?'}</h2><p className="mt-1 text-mute" data-testid="ask">{cur ? cur.to[0].startsWith('rail') ? 'Енді қызыл жолақтың бос тесігін бас.' : `Енді UNO тақтасынан ${pinName(cur.to[0])} деген жазуды тауып, сол аяқты бас.` : 'Сахнадағы сары шеңберді немесе төмендегі сымды бас.'}</p>
        <ul className="mt-3 grid gap-2">{lab.wires.map((w) => { const pin = plugged[w.id]; return <li key={w.id}><button data-wire={w.id} disabled={!!pin} aria-pressed={pick === w.id} onClick={() => choose(pick === w.id ? null : w.id)} className={`flex min-h-12 w-full items-center gap-3 rounded-2xl border-2 px-3 py-1.5 text-left font-bold ${pick === w.id ? 'border-lamp bg-[#fffaf0]' : pin ? 'border-transparent bg-good-soft' : 'border-transparent bg-ice'}`}><i className="h-3 w-8 shrink-0 rounded-full" style={{ background: w.color }} /><span className="flex-1">{w.name}</span>{pin ? <span className="flex items-center gap-1 text-good">{real(pin)}<Check size={18} strokeWidth={3.4} /></span> : <span className="text-mute">→ {w.to[0].startsWith('rail') ? 'қызыл жолақ' : pinName(w.to[0])}</span>}</button></li> })}</ul>
        {cur && <><button className="btn btn-ghost mt-2 !px-2" aria-expanded={asList} onClick={() => setAsList(!asList)}><List size={19} />Аяқтар тізімі</button>{asList && <div className="flex flex-wrap gap-1.5" data-testid="pinlist">{targets.map((p) => <button key={p} data-to={p} disabled={used.has(p)} onClick={() => connect(cur, p)} className="min-h-11 min-w-11 rounded-xl bg-ice px-2.5 font-extrabold disabled:opacity-40">{p.startsWith('rail') ? `+${p.slice(5)}` : pinName(p)}</button>)}</div>}</>}</div>}
      {stage === 1 && <div className="card p-4 sm:p-5"><h2 className="text-xl">Схема жиналды!</h2><p className="mt-1 text-mute">Сымдардың бәрі орнында. UNO қуатты USB кабелі арқылы компьютерден алады.</p><button className="btn btn-lamp mt-4 w-full text-lg" data-testid="power" onClick={() => { setPower(true); setNote(null); sfx('good') }}><Power size={21} />USB кабелін қосу</button></div>}
      {stage === 2 && <div className="card p-4 sm:p-5"><h2 className="text-xl">{lab.knobs.length ? 'Бағдарламаны бапта' : 'Сынап көр'}</h2><p className="mt-1 text-mute">{lab.run}</p><div className="mt-4 grid gap-3">
        {lab.input && <label className="rounded-2xl bg-ice p-3 font-bold">{lab.input.label}: <b className="tabular-nums" data-testid="x">{x} {lab.input.unit}</b><input type="range" min={lab.input.min} max={lab.input.max} step={lab.input.step} value={x} onChange={(e) => setX(+e.target.value)} className="mt-2 h-8 w-full accent-royal" aria-label={lab.input.label} /><span className="flex justify-between text-sm text-mute"><span>{lab.input.low}</span><span>{lab.input.high}</span></span></label>}
        {lab.knobs.map(({ key, ...k }) => <Num key={key} {...k} v={cfg[key]} set={(v) => tune({ [key]: v })} />)}
        {lab.press && (over ? <button className="btn btn-lamp text-lg" data-testid="again" onClick={again}><RotateCcw size={20} />Тағы бір рет</button> : <button className="btn btn-danger text-lg" data-testid="press" onClick={press} disabled={held}>{lab.press}</button>)}</div>
        <button className="btn btn-ghost mt-3 !px-2" aria-expanded={src} onClick={() => setSrc(!src)}><Code2 size={19} />{src ? 'Кодты жасыру' : 'Нағыз Arduino кодын көру'}</button>{src && <pre className="max-h-72 overflow-auto rounded-2xl bg-navy p-4 text-[13px] leading-relaxed text-white" tabIndex={0}>{code(lab.id, cfg)}</pre>}</div>}
      {note && <p role="status" className={`rounded-card p-4 text-lg font-bold ${note.ok ? 'bg-good-soft' : 'bg-warn-soft'}`}>{note.text}</p>}
      {(win || was) && <div className="grid gap-2">{onNext && <button className="btn btn-lamp w-full text-lg" onClick={onNext} data-testid="next">Келесі жоба<ArrowRight size={20} /></button>}{onEnd && <button className={`btn w-full text-lg ${onNext ? 'btn-soft' : 'btn-lamp'}`} onClick={onEnd} data-testid="end"><Flag size={20} />Лагерьдің қорытындысы</button>}</div>}
      <div className="flex gap-2">{Object.keys(plugged).length > 0 && <button className="btn btn-ghost !px-3" onClick={reset}><RotateCcw size={18} />Қайта жинау</button>}{power && <button className="btn btn-ghost !px-3" onClick={() => { setPower(false); setPressed(null) }}><Cable size={18} />Кабельді ажырату</button>}</div>
      <details className="px-2 text-sm text-mute"><summary className="cursor-pointer py-2 font-bold">3D модельдердің авторлары</summary><p className="pb-2">HC-SR04, SG90, есік, батырма, сым ұшы, тұтқа, динамик, жарық датчигі: FreeCAD-library (Charles Fox, Gafeju, WladIMirG, Yorik van Havre, hasecilu), CC BY 3.0. Жарық диодтары, түйіспе аяқ, табло, DHT11: KiCad Packages3D, CC BY-SA 4.0. Қозғалыс датчигі: Sajitha Aldeniya, CC BY-SA 4.0. Сынақ тақтасы: Adafruit, MIT. Көлік: Guido Odendahl, Eric Chadwick (Khronos), CC0. Ағаш суреті: Poly Haven, CC0. Модельдердің түсі мен өлшемі өзгертілді. <a className="underline" href={`${import.meta.env.BASE_URL}models/CREDITS.md`} target="_blank" rel="noreferrer">Толық тізім</a></p></details></section></main>
}
const Num = ({ label, unit, v, min, max, step = 1, set, dot, names }: { label: string; unit: string; v: number; min: number; max: number; step?: number; set: (v: number) => void; dot?: string; names?: string[] }) => <div className="flex items-center gap-2 rounded-2xl bg-ice p-2 pl-3 font-bold">{dot && <i className="h-5 w-5 shrink-0 rounded-full" style={{ background: dot }} />}<span className="flex-1 leading-tight">{label}</span><button className="icon-btn !bg-[var(--surface)]" disabled={v <= min} onClick={() => { set(v - step); sfx('tap') }} aria-label={`${label}: азайту`}><Minus /></button><b className="w-20 text-center text-xl tabular-nums" aria-live="polite">{names ? names[v - min] : `${`${v}`.replace('.', ',')} ${unit}`}</b><button className="icon-btn !bg-[var(--surface)]" disabled={v >= max} onClick={() => { set(v + step); sfx('tap') }} aria-label={`${label}: көбейту`}><Plus /></button></div>
