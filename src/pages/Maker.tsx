import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Blocks, Check, ChevronDown, Copy, Download, Gamepad2, Grid3x3, Image, Maximize, Play, Plus, Smile, Square, Trash2 } from 'lucide-react'
import { db, newId } from '@/app/db'
import { useApp, useHero } from '@/app/store'
import type { Project } from '@/app/types'
import { backgrounds } from '@/content/backgrounds'
import { sprite as makeSpr } from '@/content/build'
import { checkMissions, factsOf, hatsFor, missions, paletteFor, starter } from '@/content/missions'
import { makeSprite } from '@/engine/drawing/raster'
import { BlockEditor } from '@/engine/game/BlockEditor'
import { campDay } from '@/content/camp'
import { cloneScript } from '@/engine/game/blocks'
import { BlockView } from '@/engine/game/BlockView'
import { bgThumb } from '@/engine/game/export'
import { library } from '@/engine/game/looks'
import { Player } from '@/engine/game/Player'
import { Bg, Look, Stage } from '@/engine/game/Stage'
import { type Background, type GameDoc, type GSprite, H, W } from '@/engine/game/types'
import { named, useAssets } from '@/engine/game/useAssets'
import { Celebrate, Confirm, Empty, Loading, Modal } from '@/components/ui'
import { sfx } from '@/engine/sfx'
import { saveGameFile } from './PlayGame'

const MAX = 14
/** Ойын шеберханасы. Күн берілсе (?day=2…4) – тапсырмалары бар сабақ, берілмесе – еркін режим */
export default function Maker() {
  const { id: param = 'my' } = useParams(), day = Math.max(0, Math.min(4, +(useSearchParams()[0].get('day') ?? 0) || 0)), nav = useNavigate(), loaded = useHero((s) => s.loaded)
  const id = useMemo(() => (param === 'new' ? newId() : param), [param]), [doc, setDoc] = useState<GameDoc | null | undefined>(undefined), made = useRef(Date.now()), [own, setOwn] = useState<Project[]>([])
  useEffect(() => {
    let on = true
    void (async () => {
      const [p, all] = await Promise.all([db.get(id).catch(() => undefined), db.list().catch(() => [] as Project[])]); if (!on) return
      setOwn(all); const world = all.find((x) => x.id === 'my-world')
      if (p?.data.kind === 'game') {
        made.current = p.createdAt
        // Фон кейін өзгертілсе, ойындағы көшірмесі де жаңарады
        const bgs = p.data.doc.bgs.map((b): Background => { const s = all.find((x) => x.id === b.name); return s?.data.kind === 'background' ? { name: s.id, nodes: s.data.nodes } : b })
        return setDoc({ ...p.data.doc, bgs })
      }
      const own = /^(camp|home)-([1-4])$/.exec(param), theme = own && campDay(+own[2])
      if (param !== 'my' && param !== 'new' && !theme) return setDoc(null)
      const s = starter(param === 'my' ? day : 0); if (theme) return setDoc({ ...s, title: own[1] === 'camp' ? theme.title : theme.home.title }); setDoc(world?.data.kind === 'background' ? { ...s, bgs: [{ name: world.id, nodes: world.data.nodes }] } : s)
    })()
    return () => { on = false }
  }, [id, param]) // eslint-disable-line
  if (doc === undefined || !loaded) return <Loading text="Шеберхана ашылып жатыр…" />
  if (!doc) return <div className="page"><Empty pic="ship" title="Бұл ойын табылмады" text="Ол өшірілген болуы мүмкін."><button className="btn btn-primary" onClick={() => nav('/projects')}>Жобаларыма оралу</button></Empty></div>
  return <Workshop key={id} id={id} day={day} initial={doc} created={made.current} own={own} />
}
type Tab = 'blocks' | 'sprite' | 'bg' | 'game'
function Workshop({ id, day, initial, created, own }: { id: string; day: number; initial: GameDoc; created: number; own: Project[] }) {
  const nav = useNavigate(), { settings, activities, completeActivity, completeStep } = useApp(), assets = useAssets()
  const [doc, setDoc] = useState(initial), [sel, setSel] = useState(initial.sprites[0]?.id ?? ''), [tab, setTab] = useState<Tab>('blocks'), [run, setRun] = useState<GameDoc | null>(null), [active, setActive] = useState<string[]>([]), [level, setLevel] = useState(1), [axes, setAxes] = useState(false), [add, setAdd] = useState(false), [note, setNote] = useState(''), [del, setDel] = useState(false), [open, setOpen] = useState<string | null>(null), [party, setParty] = useState(false)
  const show = useMemo(() => named(doc, assets), [doc, assets]), sp = show.sprites.find((s) => s.id === sel), stage = useRef<HTMLDivElement>(null), act = `build${day}`, flags = activities.build4?.doneSteps
  const list = missions[day] ?? [], [ok, setOk] = useState<boolean[]>(() => list.map(() => false)), done = !!activities[act]?.done

  const cur = useRef(doc), saved = useRef<GameDoc | null>(initial), timer = useRef(0); cur.current = doc
  const save = useCallback(async () => {
    clearTimeout(timer.current); const d = cur.current; if (d === saved.current) return
    try { await db.put({ id, name: d.title.trim() || 'Менің ойыным', createdAt: created, updatedAt: Date.now(), thumb: await bgThumb(d.bgs[0]), data: { kind: 'game', doc: d } }); saved.current = d; setNote('Сақталды') } catch { setNote('Сақталмады. Браузерде орын жетпеуі мүмкін.') }
  }, [id, created])
  useEffect(() => { if (doc === saved.current) return; setNote(''); timer.current = window.setTimeout(() => void save(), 700); return () => clearTimeout(timer.current) }, [doc, save])
  useEffect(() => () => void save(), [save])
  useEffect(() => { const t = setTimeout(() => setOk(checkMissions(day, factsOf(doc, assets, flags ?? []))), 350); return () => clearTimeout(t) }, [doc, assets, day, flags])
  const count = ok.filter(Boolean).length, all = list.length > 0 && count === list.length
  useEffect(() => { if (all && !done) { completeActivity(act, { xp: 80, crystals: 6 }); setParty(true); sfx('win') } }, [all, done, act, completeActivity])

  const edit = (f: (d: GameDoc) => GameDoc) => { setDoc(f); setRun(null) }
  const patch = (sid: string, p: Partial<GSprite>) => edit((d) => ({ ...d, sprites: d.sprites.map((s) => (s.id === sid ? { ...s, ...p } : s)) }))
  const insert = (look: string, name: string, img?: GSprite['img']) => {
    const same = doc.sprites.filter((s) => s.name.replace(/ \d+$/, '') === name).length
    // Күннің мысалдарындағы атаулармен сәйкес келуі үшін негізгі кейіпкердің id-і әрқашан 'hero'
    const s = makeSpr(look === 'hero' && !doc.sprites.some((x) => x.id === 'hero') ? 'hero' : `s${newId().slice(0, 8)}`, same ? `${name} ${same + 1}` : name, look, Math.round(Math.random() * 16 - 8) * 15, Math.round(Math.random() * 10 - 4) * 15, [], look === 'hero' ? 100 : 70)
    edit((d) => ({ ...d, sprites: [...d.sprites, img ? { ...s, img } : s] })); setSel(s.id); setAdd(false); setTab('blocks'); sfx('place')
  }
  const drag = (sid: string | null, e: React.PointerEvent) => {
    if (!sid) return
    setSel(sid); const svg = stage.current?.querySelector('svg'), m = svg?.getScreenCTM()?.inverse(), s = doc.sprites.find((x) => x.id === sid)!; if (!m) return
    const at = (ev: { clientX: number; clientY: number }) => ({ x: ev.clientX * m.a + m.e, y: -(ev.clientY * m.d + m.f) }), p0 = at(e), clamp = (v: number, k: number) => Math.round(Math.max(-k, Math.min(k, v)) / 5) * 5
    const move = (ev: PointerEvent) => { const p = at(ev); setDoc((d) => ({ ...d, sprites: d.sprites.map((x) => (x.id === sid ? { ...x, x: clamp(s.x + p.x - p0.x, W - 10), y: clamp(s.y + p.y - p0.y, H - 10) } : x)) })) }
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  const file = async () => { setNote('Файл дайындалып жатыр…'); try { await save(); await saveGameFile(doc, assets); if (id === 'my' && day === 4) completeStep('build4', 'shown', 0, { xp: 15, crystals: 1 }); setNote('Файл жүктелді') } catch { setNote('Файл жасалмады. Қайта көр.') } }
  const full = async () => { await save(); nav(`/play/${id}${day ? `?day=${day}` : ''}`) }
  const lv = Math.min(level, doc.bgs.length), q = day ? `/day/${day}` : '/projects'
  const T = ({ t, icon: I, children }: { t: Tab; icon: typeof Blocks; children: string }) => <button role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`flex min-h-11 items-center gap-2 rounded-2xl px-3.5 font-extrabold ${tab === t ? 'bg-royal text-white' : 'bg-white'}`}><I size={19} />{children}</button>
  return <div className="min-h-dvh bg-ice">{party && <Celebrate />}
    <header className="flex flex-wrap items-center gap-2 bg-white px-3 py-2 sm:px-5"><button className="icon-btn embed-hide" onClick={() => { void save().then(() => nav(q)) }} aria-label="Шығу"><ArrowLeft /></button><input className="field !min-h-11 !w-auto min-w-0 flex-1 sm:max-w-xs" value={doc.title} maxLength={28} aria-label="Ойын аты" onChange={(e) => { const title = e.target.value; setDoc((d) => ({ ...d, title })) }} /><span role="status" className="min-w-20 text-sm font-bold text-mute">{note}</span>
      <div className="ml-auto flex gap-2"><button className="btn btn-soft !min-h-11" onClick={() => void file()} title="Файл етіп жүктеу"><Download size={20} /><span className="hidden md:inline">Файл етіп жүктеу</span></button><button className="btn btn-soft !min-h-11" onClick={() => void full()} data-testid="full" title="Толық экранда ойнау"><Maximize size={20} /><span className="hidden md:inline">Толық экранда ойнау</span></button>{day > 0 && <button className={`btn !min-h-11 ${done ? 'btn-primary' : 'btn-soft'}`} data-testid="to-quiz" onClick={() => void save().then(() => nav(`/quiz/${day}`))}>{done ? 'Қорытындыға өту' : 'Кейін аяқтаймын'}<ArrowRight size={20} /></button>}</div></header>
    <main className="mx-auto grid max-w-[1440px] items-start gap-4 p-3 pb-24 sm:p-5 lg:grid-cols-[minmax(320px,500px)_minmax(0,1fr)]">
      <section className="grid min-w-0 gap-3">
        {doc.bgs.length > 1 && !run && <div className="flex flex-wrap gap-2">{doc.bgs.map((_, i) => <button key={i} aria-pressed={lv === i + 1} onClick={() => setLevel(i + 1)} className={`min-h-10 rounded-2xl px-4 font-extrabold ${lv === i + 1 ? 'bg-navy text-white' : 'bg-white'}`}>{i + 1}-деңгей</button>)}</div>}
        {run ? <Player doc={run} assets={assets} volume={settings.sfx ? settings.volume : 0} axes={axes} direct onActive={setActive} onEnd={(r) => { if (r === 'win' && id === 'my' && day === 4) completeStep('build4', 'won', 0, { xp: 15, crystals: 1 }) }} /> : <div ref={stage} className="aspect-[4/3] overflow-hidden rounded-[20px]"><Stage doc={show} assets={assets} axes={axes} level={lv} sel={sel} onDown={drag} /></div>}
        <div className="flex flex-wrap items-center gap-2">{run ? <button className="btn btn-soft flex-1" onClick={() => setRun(null)}><Square size={18} />Тоқтату</button> : <button className="btn btn-primary flex-1" data-testid="run" onClick={() => setRun({ ...show })}><Play size={20} />Іске қосу</button>}<button className={`btn btn-soft ${axes ? '!bg-lamp' : '!bg-white'}`} aria-pressed={axes} onClick={() => setAxes(!axes)}><Grid3x3 size={20} />Тор</button>{sp && <b className="w-full text-sm tabular-nums text-mute sm:w-auto">x: {`${sp.x}`.replace('-', '−')} y: {`${sp.y}`.replace('-', '−')}</b>}</div>
        <ul className="flex flex-wrap gap-2" aria-label="Спрайттар">{show.sprites.map((s) => <li key={s.id}><button aria-pressed={sel === s.id} data-pick-sprite={s.id} onClick={() => setSel(s.id)} className={`grid w-[84px] justify-items-center rounded-2xl border-[3px] bg-white p-1.5 text-center text-[13px] font-bold leading-tight ${sel === s.id ? 'border-lamp' : 'border-transparent'}`}><svg viewBox="-50 -50 100 100" className="h-12 w-12 rounded-xl bg-[#cfe0fb]" aria-hidden><Look s={s} assets={assets} /></svg><span className="w-full truncate">{s.name}</span></button></li>)}
          {doc.sprites.length < MAX && <li><button className="grid h-full min-h-[82px] w-[84px] place-items-center content-center rounded-2xl border-[3px] border-dashed border-[#9fb4e6] text-[13px] font-bold text-royal" data-testid="add-sprite" onClick={() => setAdd(true)}><Plus />Спрайт қосу</button></li>}</ul>
        {list.length > 0 && <div className="rounded-[22px] bg-white p-4"><div className="mb-2 flex items-baseline justify-between"><h2 className="text-xl">Бүгінгі тапсырма</h2><b className="tabular-nums text-mute" data-testid="missions">{count} / {list.length}</b></div><ul className="grid gap-1.5">{list.map((m, i) => <li key={m.id} data-mission={m.id} data-ok={ok[i]} className={`rounded-2xl ${ok[i] ? 'bg-good-soft' : 'bg-ice'}`}><button aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)} className={`flex min-h-11 w-full items-center gap-2.5 px-3 py-2 text-left font-bold ${ok[i] ? 'text-good' : ''}`}><span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${ok[i] ? 'border-good bg-good text-white' : 'border-[#b9c7e8]'}`}>{ok[i] && <Check size={15} strokeWidth={4} />}</span><span className="flex-1">{m.text}</span><ChevronDown size={18} className={open === m.id ? 'rotate-180' : ''} /></button>
          {open === m.id && <div className="grid gap-2 px-3 pb-3 pl-11"><ul className="grid gap-1">{m.how.map((h) => <li key={h}>{h}</li>)}</ul>{m.id === 'anim' && !assets.hero?.walk && <Link to="/costume" className="btn btn-soft w-fit !bg-white">Костюм салу</Link>}{m.example && <details><summary className="cursor-pointer font-extrabold text-royal">Мысалын көру</summary><div className="mt-2"><BlockView small scripts={m.example.scripts()} sprites={[{ id: 'hero', name: show.sprites.find((s) => s.look === 'hero')?.name ?? 'Кейіпкерім' }]} /></div></details>}</div>}</li>)}</ul>{all && <p className="mt-3 rounded-2xl bg-lamp p-3 text-center text-lg font-extrabold">Бәрі орындалды! Енді ойыныңды қалағаныңша байыта бер.</p>}</div>}
      </section>
      <section className="min-w-0"><div className="mb-3 flex flex-wrap gap-2" role="tablist"><T t="blocks" icon={Blocks}>Блоктар</T><T t="sprite" icon={Smile}>Спрайт</T><T t="bg" icon={Image}>Фон</T><T t="game" icon={Gamepad2}>Ойын</T></div>
        {(tab === 'blocks' || tab === 'sprite') && !sp && <p className="rounded-[22px] bg-white p-6 text-lg font-bold">Алдымен спрайт таңда немесе жаңасын қос.</p>}
        {tab === 'blocks' && sp && <><p className="mb-2 flex items-center gap-2 font-extrabold"><svg viewBox="-50 -50 100 100" className="w-10 rounded-xl bg-white" aria-hidden><Look s={sp} assets={assets} /></svg>{sp.name} бағдарламасы</p><BlockEditor scripts={sp.scripts} onChange={(scripts) => patch(sp.id, { scripts })} palette={paletteFor(day)} hatList={hatsFor(day)} sprites={show.sprites} self={sp.id} levels={doc.bgs.length} running={active} volume={settings.volume} /></>}
        {tab === 'sprite' && sp && <div className="grid gap-4 rounded-[22px] bg-white p-5"><label className="font-bold">Аты<input className="field mt-1" value={sp.name} maxLength={18} disabled={sp.look === 'hero' && !!assets.hero?.name} onChange={(e) => patch(sp.id, { name: e.target.value })} /></label>
          <label className="font-bold">Өлшемі: {sp.size}%<input type="range" min="20" max="250" step="5" value={sp.size} onChange={(e) => patch(sp.id, { size: +e.target.value })} className="h-9 w-full accent-royal" /></label>
          {(['x', 'y'] as const).map((k) => <label key={k} className="font-bold">{k === 'x' ? 'x: солдан оңға' : 'y: төменнен жоғары'} – {`${sp[k]}`.replace('-', '−')}<input type="range" min={k === 'x' ? -W + 10 : -H + 10} max={k === 'x' ? W - 10 : H - 10} step="5" value={sp[k]} onChange={(e) => patch(sp.id, { [k]: +e.target.value })} className="h-9 w-full accent-royal" /></label>)}
          {doc.bgs.length > 1 && <fieldset><legend className="mb-1.5 font-bold">Қай деңгейде болады?</legend><div className="flex flex-wrap gap-2">{doc.bgs.map((_, i) => { const n = i + 1, on = !sp.on?.length || sp.on.includes(n); return <button key={n} aria-pressed={on} onClick={() => { const now = sp.on?.length ? sp.on : doc.bgs.map((_, k) => k + 1), next = on ? now.filter((x) => x !== n) : [...now, n].sort(); if (next.length) patch(sp.id, { on: next.length === doc.bgs.length ? undefined : next }) }} className={`min-h-11 rounded-2xl px-4 font-extrabold ${on ? 'bg-royal text-white' : 'bg-ice'}`}>{n}-деңгей</button> })}</div></fieldset>}
          <div className="flex flex-wrap gap-2">{doc.sprites.length < MAX && <button className="btn btn-soft" onClick={() => { const c = { ...doc.sprites.find((s) => s.id === sp.id)!, id: `s${newId().slice(0, 8)}`, x: Math.min(W - 10, sp.x + 40), scripts: sp.scripts.map(cloneScript) }; const base = c.name.replace(/ \d+$/, ''); c.name = `${base} ${doc.sprites.filter((s) => s.name.replace(/ \d+$/, '') === base).length + 1}`; edit((d) => ({ ...d, sprites: [...d.sprites, c] })); setSel(c.id) }}><Copy size={19} />Көшіру</button>}<button className="btn btn-danger" onClick={() => setDel(true)}><Trash2 size={19} />Өшіру</button></div></div>}
        {tab === 'bg' && <Backs doc={doc} own={own} lv={lv} edit={edit} setLevel={setLevel} many={day === 0 || day === 4} onNew={() => void save().then(() => nav('/world/new'))} />}
        {tab === 'game' && <div className="grid gap-4 rounded-[22px] bg-white p-5"><button role="switch" aria-checked={doc.menu} onClick={() => edit((d) => ({ ...d, menu: !d.menu }))} className="flex items-center justify-between gap-3 text-left text-lg font-extrabold">Ойын басында мәзір шықсын<i className={`relative h-8 w-14 shrink-0 rounded-full ${doc.menu ? 'bg-good' : 'bg-[#b9c7e8]'}`}><i className={`absolute top-1 h-6 w-6 rounded-full bg-white ${doc.menu ? 'left-7' : 'left-1'}`} /></i></button>
          <label className="font-bold">Нұсқау: қалай ойнайды?<textarea className="field mt-1 min-h-24 py-2" value={doc.intro} maxLength={140} placeholder="Жебемен жүр. 10 кристалл жина, бұлттан қаш!" onChange={(e) => { const intro = e.target.value; edit((d) => ({ ...d, intro, menu: d.menu || !!intro })) }} /></label>
          <label className="font-bold">Жеңіс экранының сөзі<input className="field mt-1" value={doc.winText} maxLength={50} onChange={(e) => { const winText = e.target.value; edit((d) => ({ ...d, winText })) }} /></label><label className="font-bold">Жеңіліс экранының сөзі<input className="field mt-1" value={doc.loseText} maxLength={50} onChange={(e) => { const loseText = e.target.value; edit((d) => ({ ...d, loseText })) }} /></label><p className="text-mute">Ойынның атын жоғарғы жолға жаз. Мәзір толық экранда ойнағанда көрінеді.</p></div>}
      </section></main>
    <Modal open={add} onClose={() => setAdd(false)} title="Спрайт қосу" wide><Library own={own} hero={!doc.sprites.some((s) => s.look === 'hero')} onPick={insert} /></Modal>
    <Confirm open={del} onClose={() => setDel(false)} title="Спрайтты өшіреміз бе?" text={`«${sp?.name}» бағдарламасымен бірге өшеді.`} yes="Иә, өшіру" onYes={() => { edit((d) => ({ ...d, sprites: d.sprites.filter((s) => s.id !== sel) })); setSel(doc.sprites.find((s) => s.id !== sel)?.id ?? '') }} /></div>
}
function Backs({ doc, own, lv, edit, setLevel, many, onNew }: { doc: GameDoc; own: Project[]; lv: number; edit: (f: (d: GameDoc) => GameDoc) => void; setLevel: (n: number) => void; many: boolean; onNew: () => void }) {
  const mine = own.filter((p) => p.data.kind === 'background'), now = doc.bgs[lv - 1], put = (b: Background) => { edit((d) => ({ ...d, bgs: d.bgs.map((x, i) => (i === lv - 1 ? b : x)) })); sfx('tap') }
  const cell = (key: string, title: string, bg: Background, on: boolean) => <button key={key} aria-pressed={on} data-bg={key} onClick={() => put(bg)} className={`rounded-2xl border-4 bg-ice p-1 text-sm font-bold ${on ? 'border-lamp' : 'border-transparent'}`}><svg viewBox={`${-W} ${-H} ${W * 2} ${H * 2}`} className="w-full rounded-xl" aria-hidden><Bg bg={bg} /></svg><span className="block truncate py-1">{title}</span></button>
  return <div className="grid gap-4 rounded-[22px] bg-white p-5"><div className="flex flex-wrap items-center gap-2"><h2 className="mr-auto text-xl">{doc.bgs.length > 1 ? `${lv}-деңгейдің фоны` : 'Ойынның фоны'}</h2>{many && doc.bgs.length < 5 && <button className="btn btn-primary !min-h-11" data-testid="add-level" onClick={() => { edit((d) => ({ ...d, bgs: [...d.bgs, { preset: backgrounds[(d.bgs.length * 2 + 1) % backgrounds.length].id }] })); setLevel(doc.bgs.length + 1) }}><Plus size={19} />Деңгей қосу</button>}{many && doc.bgs.length > 1 && <button className="btn btn-soft !min-h-11" onClick={() => { edit((d) => ({ ...d, bgs: d.bgs.filter((_, i) => i !== lv - 1), sprites: d.sprites.map((s) => { if (!s.on?.length) return s; const on = s.on.filter((n) => n !== lv).map((n) => (n > lv ? n - 1 : n)); return { ...s, on: on.length ? on : undefined } }) })); setLevel(Math.max(1, lv - 1)) }}><Trash2 size={19} />Осы деңгейді алып тастау</button>}</div>
    <h3 className="font-extrabold">Менің фондарым</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{mine.map((p) => p.data.kind === 'background' && cell(p.id, p.name, { name: p.id, nodes: p.data.nodes }, now?.name === p.id))}<button onClick={onNew} className="grid min-h-28 place-items-center content-center rounded-2xl border-[3px] border-dashed border-[#9fb4e6] font-bold text-royal"><Plus />Жаңа фон салу</button></div>
    <h3 className="font-extrabold">Дайын фондар</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{backgrounds.map((b) => cell(b.id, b.title, { preset: b.id }, now?.preset === b.id))}</div></div>
}
function Library({ own, hero, onPick }: { own: Project[]; hero: boolean; onPick: (look: string, name: string, img?: GSprite['img']) => void }) {
  const mine = own.filter((p) => p.data.kind === 'drawing' || p.data.kind === 'pixel'), none = { hero: null }, assets = useAssets()
  const pick = async (p: Project) => { const s = p.data.kind === 'drawing' ? await makeSprite(p.data.nodes, 260) : { url: p.thumb, w: 80, h: 80 }; if (s) onPick('img', p.name.slice(0, 18), { url: s.url, w: s.w, h: s.h }) }
  const c = 'rounded-2xl bg-ice p-2 text-center text-sm font-bold hover:bg-[#e2eafb]'
  return <div>{(mine.length > 0 || hero) && <><h3 className="mb-2 font-extrabold">Өзім салғандар</h3><div className="mb-5 grid grid-cols-3 gap-2 sm:grid-cols-5">{hero && <button className={c} onClick={() => onPick('hero', 'Кейіпкерім')}><svg viewBox="-50 -50 100 100" aria-hidden><Look s={{ look: 'hero' }} assets={assets} /></svg>{assets.hero?.name || 'Кейіпкерім'}</button>}{mine.map((p) => <button key={p.id} className={c} onClick={() => void pick(p)}><img src={p.thumb} alt="" className="aspect-square w-full object-contain" />{p.name}</button>)}</div></>}
    <h3 className="mb-2 font-extrabold">Дайын спрайттар</h3><div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{library.map((l) => <button key={l.id} data-lib={l.id} className={c} onClick={() => onPick(l.id, l.name)}><svg viewBox="-50 -50 100 100" aria-hidden><Look s={{ look: l.id }} assets={none} /></svg>{l.name}</button>)}</div><p className="mt-4 text-mute">Өз спрайтыңды «Студия» бөлімінде салып, осы жерден ала аласың.</p></div>
}
