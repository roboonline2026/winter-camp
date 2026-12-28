import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react'
import { Air, type Ask } from '@/components/Air'
import { Board } from '@/components/Board'
import { Blocks, OneBlock } from '@/components/ScratchBlocks'
import { fresh } from '@/app/build'
import { ThemeSwitch } from '@/components/ThemeSwitch'
import { Pic } from '@/components/ui'
import type { Blk } from '@/content/blocks'
import type { CampDay } from '@/content/camp'
import { type Facts, type Scene, scriptOf } from '@/content/script'
import { shuffle } from '@/engine/lesson/activities'
import { Player } from '@/engine/game/Player'
import type { GameDoc } from '@/engine/game/types'
import { named, useAssets } from '@/engine/game/useAssets'
import { sfx } from '@/engine/sfx'
import { Box } from './Home'

export interface LessonProps {
  day: CampDay; lab: string
  /** Балада эфирге рұқсат, мұғалімде Zoom сілтемесінің орны */
  ask?: Ask; corner?: ReactNode
  at: number; ok: string[]; onAt: (i: number) => void; onOk: (id: string) => void
  onBack: () => void
  /** Күн нешінші рет басталды: жаңа айналымда зертхана таза ашылады */
  round?: number
  /** Мұғалім қайта жасауды сұраған қадамдар */
  redo?: string[]
  /** Соңғы бетте көрінетін бөлік: үй тапсырмасына өту */
  finish?: ReactNode
}
const kinds: Record<Scene['kind'], string> = { result: 'Нәтиже', theory: 'Теория', pick: 'Тапсырма', sort: 'Тапсырма', order: 'Тапсырма', make: 'Зертхана', end: 'Қорытынды' }

/** Сабақ сценарийі: оқушы мен мұғалім бір бетті көреді. Сол жақ бұрышта эфир, оң жақта теория, тапсырма немесе зертхана */
export function Lesson({ day, lab, ask, corner, at, ok, onAt, onOk, onBack, round, redo, finish }: LessonProps) {
  const list = scriptOf(day), i = Math.min(at, list.length - 1), s = list[i], solved = ok.includes(s.id), make = s.kind === 'make', main = useRef<HTMLElement>(null)
  const frame = useRef<HTMLIFrameElement>(null), [live, setLive] = useState(false), [wide, setWide] = useState(false), [labOn, setLabOn] = useState(make)
  // Зертхана бірінші керек болардан бір қадам бұрын жүктеледі де, сабақ біткенше жабылмайды: жоба сақталып тұрады
  useEffect(() => { if (make || list[i + 1]?.kind === 'make') setLabOn(true); main.current?.scrollTo(0, 0) }, [i]) // eslint-disable-line
  // Scratch редакторына кемінде 890×600 px керек. Орын аз болса, терезе тұтас кішірейеді: сахна кесілмейді, батырмалар спрайттарды жаппайды. Телефонда өз өлшемінде қалады
  const box = useRef<HTMLDivElement>(null), [fit, setFit] = useState<CSSProperties>()
  useEffect(() => {
    if (lab.endsWith('/circuit')) return
    const o = new ResizeObserver(([e]) => { const { width: w, height: h } = e.contentRect; const k = Math.max(0.68, Math.min(1, w / 890, h / 600)); setFit(w >= 600 && k < 1 ? { width: w / k, height: h / k, transform: `scale(${k})`, transformOrigin: '0 0' } : undefined) })
    o.observe(box.current!); return () => o.disconnect()
  }, [lab])
  const flush = async () => (await frame.current?.contentWindow?.labFlush?.()) !== false
  const go = (n: number) => { if (make) void flush(); onAt(n) }
  const done = (id: string) => { if (!ok.includes(id)) { sfx('good'); onOk(id) } }
  return <div className="flex min-h-dvh flex-col bg-page lg:h-dvh">
    <header className="flex items-center gap-3 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => void flush().then((x) => x && onBack())} aria-label="Сабақтан шығу"><ArrowLeft /></button><h1 className="min-w-0 truncate text-xl md:shrink-0">{`${day.id}-күн. ${day.title}`}</h1>
      <nav className="hidden min-w-0 flex-1 gap-1 md:flex" aria-label="Сабақ қадамдары">{list.map((x, n) => <button key={x.id} onClick={() => go(n)} title={`${kinds[x.kind]}: ${x.title}`} aria-label={`${n + 1}. ${x.title}`} aria-current={n === i ? 'step' : undefined} className="flex h-10 min-w-0 flex-1 items-center"><i className={`h-1.5 w-full rounded-full ${n === i ? 'bg-royal' : ok.includes(x.id) ? 'bg-good' : 'bg-[#dfe7f5]'}`} /></button>)}</nav><b className="ml-auto shrink-0 whitespace-nowrap tabular-nums">{i + 1} / {list.length}</b><ThemeSwitch /></header>
    <div className={`grid flex-1 gap-3 p-3 lg:min-h-0 ${make ? 'lg:gap-2 lg:p-2' : ''} ${wide ? (make ? 'lg:grid-cols-[minmax(0,1fr)_clamp(600px,54vw,1000px)]' : 'lg:grid-cols-[minmax(0,1fr)_clamp(420px,34vw,640px)]') : live ? 'lg:grid-cols-[clamp(340px,32vw,560px)_minmax(0,1fr)]' : make ? 'lg:grid-cols-[clamp(310px,27vw,420px)_minmax(0,1fr)]' : 'lg:grid-cols-[310px_minmax(0,1fr)]'}`}>
      <aside className={`${live ? 'max-lg:contents' : ''} flex flex-col gap-3 lg:min-h-0 lg:overflow-y-auto`}><div className={`shrink-0 ${live ? 'max-lg:sticky max-lg:top-2 max-lg:z-30' : ''} ${wide && !make ? 'lg:h-full' : ''}`}>{ask ? <Air ask={ask} onLive={setLive} wide={wide} onWide={setWide} tall={!make} /> : corner}</div>
        {make ? <Todo key={s.id} s={s} again={!!redo?.includes(s.id)} /> : <ol className={`hidden card p-2.5 ${wide ? '' : 'lg:block'}`}>{list.map((x, n) => <li key={x.id}><button onClick={() => go(n)} aria-current={n === i ? 'step' : undefined} className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left ${n === i ? 'bg-ice font-semibold text-royal' : 'hover:bg-page'}`}><span className="grid w-6 shrink-0 place-items-center text-good">{ok.includes(x.id) ? <Check size={18} strokeWidth={4} /> : <span className="text-sm font-bold text-mute">{n + 1}</span>}</span><span className="leading-tight">{x.title}</span></button></li>)}</ol>}</aside>
      <section className="flex min-w-0 flex-col overflow-hidden card lg:min-h-0">
        <div ref={box} className={`relative flex-1 overflow-hidden lg:min-h-0 ${make ? 'min-h-[85dvh]' : ''}`}>
          {labOn && <iframe key={`${lab}-${round ?? 0}`} ref={frame} src={fresh(lab.slice(1))} title="Зертхана" style={fit} allow="autoplay; fullscreen; microphone; camera" className={`absolute inset-0 h-full w-full ${make ? '' : 'pointer-events-none invisible'}`} />}
          {!make && <main ref={main} className="@container relative h-full overflow-y-auto p-5 sm:p-8" data-scene={s.id}><p className="text-mute">{kinds[s.kind]}</p><h2 className="mb-6 text-3xl sm:text-4xl">{s.title}</h2><Body key={s.id} s={s} day={day} solved={solved} onDone={() => done(s.id)} finish={finish} /></main>}</div>
        <footer className={`flex flex-wrap items-center gap-3 border-t border-line ${make ? 'px-2 py-1.5 [&_.btn]:!min-h-10 [&_.btn]:!py-1' : 'p-3'}`}><button className="btn btn-soft" disabled={!i} onClick={() => go(i - 1)}><ArrowLeft size={20} />Артқа</button>{make && <Checks key={`${s.id}-${redo?.includes(s.id)}`} again={!!redo?.includes(s.id)} s={s} frame={frame} solved={solved} onDone={() => done(s.id)} />}
          <button className={`btn ml-auto ${solved ? 'btn-good' : 'btn-primary'}`} disabled={i === list.length - 1} onClick={() => { if (s.kind === 'result' || s.kind === 'theory') done(s.id); go(i + 1) }} data-testid="next">Келесі<ArrowRight size={20} /></button></footer></section>
    </div></div>
}

function Body({ s, day, solved, onDone, finish }: { s: Scene; day: CampDay; solved: boolean; onDone: () => void; finish?: ReactNode }) {
  if (s.kind === 'result' || s.kind === 'end') return <div className="grid items-start gap-8 @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">{s.demo ? <Demo doc={s.demo} /> : <Pic id={day.pic} className="mx-auto w-56 card p-5" />}
    <div><p className="mb-5 text-xl font-semibold">{s.text}</p><ul className="grid gap-3 text-lg">{s.parts.map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 shrink-0 text-good" size={20} strokeWidth={3.6} />{x}</li>)}</ul>{s.kind === 'end' && <div className="mt-7">{finish}</div>}</div></div>
  if (s.kind === 'theory') return <div className="grid items-start gap-8 @3xl:grid-cols-2"><div className="min-w-0"><ul className="grid gap-4 text-xl leading-relaxed">{s.points.map((x) => <li key={x} className="flex gap-3"><i className="mt-3 h-1.5 w-1.5 shrink-0 rounded-full bg-royal" />{x}</li>)}</ul>{s.demo && s.blocks && <div className="mt-7 overflow-x-auto"><Blocks list={s.blocks} /></div>}{(s.demo || s.board) && s.code && <Code text={s.code} />}</div>{s.demo ? <Demo doc={s.demo} axes={s.axes} /> : s.board ? <Board /> : s.blocks ? <Blocks list={s.blocks} /> : s.code && <Code text={s.code} />}</div>
  if (s.kind === 'pick') return <Pick s={s} solved={solved} onDone={onDone} />
  if (s.kind === 'sort') return <Sort s={s} solved={solved} onDone={onDone} />
  if (s.kind === 'order') return <Order s={s} solved={solved} onDone={onDone} />
  return null
}
const Note = ({ ok, children }: { ok: boolean; children: ReactNode }) => <p role="status" data-testid={ok ? 'ok' : 'miss'} className={`mt-5 rounded-2xl px-5 py-3 text-lg font-bold ${ok ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`}>{children}</p>

/** Дайын жоба: баланың өз кейіпкерімен жүреді, кейіпкері әлі болмаса – пингвинмен */
function Demo({ doc, axes }: { doc: GameDoc; axes?: boolean }) {
  const assets = useAssets(), [run, setRun] = useState(0)
  const view = useMemo(() => (assets.hero ? named(doc, assets) : { ...doc, sprites: doc.sprites.map((x) => (x.look === 'hero' ? { ...x, look: 'penguin' } : x)) }), [doc, assets])
  return <div className="mx-auto w-full max-w-[620px]"><Player key={run} doc={view} assets={assets} axes={axes} direct /><button className="btn btn-soft mt-3" onClick={() => setRun(run + 1)} data-testid="replay"><RotateCcw size={19} />Басынан көру</button></div>
}
const Code = ({ text }: { text: string }) => <pre className="w-fit max-w-full overflow-x-auto rounded-2xl bg-navy p-5 text-[16px] leading-relaxed text-white" tabIndex={0}>{text}</pre>
type Of<K extends Scene['kind']> = { s: Extract<Scene, { kind: K }>; solved: boolean; onDone: () => void }
function Pick({ s, solved, onDone }: Of<'pick'>) {
  const [sel, setSel] = useState(solved ? s.options.findIndex((o) => o.ok) : -1), o = s.options[sel]
  return <div className="max-w-3xl"><p className="mb-6 text-2xl font-bold leading-snug">{s.q}</p>{s.blocks && <div className="mb-7"><Blocks list={s.blocks} /></div>}{s.code && <div className="mb-7"><Code text={s.code} /></div>}
    <div className="grid gap-3">{s.options.map((x, i) => <button key={x.text} className={`opt text-lg ${i === sel ? (x.ok ? 'opt-good' : 'opt-bad') : ''}`} disabled={!!o?.ok} onClick={() => { setSel(i); if (x.ok) onDone(); else sfx('retry') }}>{x.text}</button>)}</div>{o && <Note ok={!!o.ok}>{o.why}</Note>}</div>
}
function Sort({ s, solved, onDone }: Of<'sort'>) {
  const [n, setN] = useState(solved ? s.items.length : 0), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null), it = s.items[n]
  const put = (b: number) => { const right = b === it.bin; setNote({ ok: right, text: right ? it.why : s.hint }); if (!right) return sfx('retry'); setN(n + 1); if (n + 1 === s.items.length) onDone(); else sfx('place') }
  return <div className="max-w-3xl"><p className="mb-6 text-2xl font-bold">{s.q}</p><p className="grid min-h-24 place-items-center card px-5 text-center text-2xl font-extrabold" data-testid="card">{it ? it.text : 'Бәрі орнында!'}</p>
    <div className="mt-4 grid grid-cols-2 items-start gap-4">{s.bins.map((b, k) => <div key={b}><button className="btn btn-primary w-full text-lg" disabled={!it} onClick={() => put(k)}>{b}</button><ul className="mt-3 grid gap-2">{s.items.slice(0, n).filter((x) => x.bin === k).map((x) => <li key={x.text} className="rounded-xl bg-good-soft px-3 py-2 font-bold">{x.text}</li>)}</ul></div>)}</div>{note && <Note ok={note.ok}>{note.text}</Note>}</div>
}
function Order({ s, solved, onDone }: Of<'order'>) {
  const mix = useMemo(() => shuffle(s.blocks), [s]), [n, setN] = useState(solved ? s.blocks.length : 0), [bad, setBad] = useState(false), end = n === s.blocks.length
  const put = (b: Blk) => { const right = b === s.blocks[n]; setBad(!right); if (!right) return sfx('retry'); setN(n + 1); if (n + 1 === s.blocks.length) onDone(); else sfx('place') }
  return <div className="max-w-3xl"><p className="mb-6 text-2xl font-bold leading-snug">{s.q}</p><div className="grid gap-6 sm:grid-cols-2"><div className="grid content-start justify-items-start gap-3">{mix.filter((b) => s.blocks.indexOf(b) >= n).map((b) => <button key={s.blocks.indexOf(b)} className="rounded-xl p-1 hover:bg-ice" onClick={() => put(b)} data-block={s.blocks.indexOf(b)}><OneBlock b={b} /></button>)}</div>
    <div className="min-h-44 rounded-card border-2 border-dashed border-line p-5"><Blocks list={s.blocks.slice(0, n)} /></div></div>{bad && <Note ok={false}>Бұл блок қазір емес. Алдымен не болуы керек?</Note>}{end && <Note ok>{s.why}</Note>}</div>
}

/** Зертханадағы қадамның нұсқауы */
const Todo = ({ s, again }: { s: Extract<Scene, { kind: 'make' }>; again: boolean }) => <div className="card p-4" data-scene={s.id}><p className="text-mute">Зертханада жаса</p><h2 className="mb-3 text-2xl">{s.title}</h2>{again && <p role="status" className="mb-3 rounded-xl bg-warn-soft px-3 py-2 font-bold text-warn" data-testid="again">Мұғалім бұл қадамды қайта жасауды сұрады. Алдымен ескі жұмысыңды ал, сосын қайтадан жаса.</p>}<ol className="grid list-decimal gap-2 pl-5 leading-normal">{s.todo.map((x) => <li key={x}>{x}</li>)}</ol>
  {s.blocks && <div className="mt-4 overflow-x-auto text-[15px]"><Blocks list={s.blocks} /></div>}</div>
/** Жобаның ішін өзі тексереді: талап орындалса, белгісі бірден жасыл болады */
function Checks({ s, frame, solved, again, onDone }: Of<'make'> & { again: boolean; frame: React.RefObject<HTMLIFrameElement | null> }) {
  const [good, setGood] = useState<boolean[]>([]), cb = useRef(onDone); cb.current = onDone
  useEffect(() => {
    let told = false, wait = again // қайта жасалатын қадам: алдымен ескі жұмыс алынуы керек
    const look = () => { let f: Facts | null = null; try { f = frame.current?.contentWindow?.labFacts?.() ?? null } catch { /* зертхана әлі ашылған жоқ */ } if (!f) return; if (s.lab && !told) { told = true; frame.current?.contentWindow?.labGo?.(s.lab); if (f.circuit?.lab !== s.lab) return } const r = s.checks.map((c) => c.ok(f)); const all = r.every(Boolean); if (!all) wait = false; setGood(wait ? r.map(() => false) : r); if (all && !wait) cb.current() }
    look(); const t = setInterval(look, 1000); return () => clearInterval(t)
  }, [s, frame, again])
  return <ul className="flex min-w-0 flex-1 flex-wrap justify-center gap-x-5 gap-y-1 max-sm:order-first max-sm:basis-full" aria-label="Тексеру">{s.checks.map((c, i) => { const on = good[i] ?? solved; return <li key={c.text} data-check={on ? 1 : 0} className={`flex items-center gap-2 font-bold leading-tight ${on ? 'text-good' : ''}`}><Box on={on} />{c.text}</li> })}</ul>
}
