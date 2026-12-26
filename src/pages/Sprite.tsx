import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Download, Eye, Pencil, X } from 'lucide-react'
import { useStore } from 'zustand'
import { useApp, useHero } from '@/app/store'
import { emotions, templates, template, wholeTemplate, type PartKey } from '@/content/art'
import { DrawBoard } from '@/engine/drawing/DrawBoard'
import { createEditor } from '@/engine/drawing/store'
import { type DemoAction, demoAt } from '@/engine/drawing/demo'
import { absPts, bbox, type DNode, docSvg, isClosed } from '@/engine/drawing/nodes'
import { download, makeSprite, type Sprite, svgToCanvas } from '@/engine/drawing/raster'
import { contrast } from '@/engine/drawing/color'
import { useNarration } from '@/engine/narration'
import { useClock } from '@/engine/lesson/LessonPlayer'
import { Narrator } from '@/components/Narrator'
import { Celebrate, Confirm, HeroImage, Loading, Shapes } from '@/components/ui'
import { Field } from '@/components/scenery'
import { sfx } from '@/engine/sfx'

const steps: { title: string; part?: PartKey; kind: 'concept' | 'draw' | 'emotion' | 'color' | 'contrast' | 'clear' | 'name' | 'profile' | 'stage' | 'save' }[] = [
  { title: 'Кейіпкерді таңда', kind: 'concept' }, { title: 'Денесі', kind: 'draw', part: 'body' }, { title: 'Басы', kind: 'draw', part: 'head' }, { title: 'Қол-аяғы', kind: 'draw', part: 'limbs' }, { title: 'Көздері', kind: 'draw', part: 'eyes' },
  { title: 'Мұрны мен аузы', kind: 'draw', part: 'face' }, { title: 'Көңіл күйі', kind: 'emotion' }, { title: 'Түстері', kind: 'color' }, { title: 'Ерекше заты', kind: 'draw', part: 'extra' }, { title: 'Анық көріне ме?', kind: 'contrast' },
  { title: 'Мөлдір фон', kind: 'clear' }, { title: 'Есімі', kind: 'name' }, { title: 'Мінездемесі', kind: 'profile' }, { title: 'Сахнаға шығу', kind: 'stage' }, { title: 'Сақтау', kind: 'save' },
]
const traits = ['Батыл', 'Мейірімді', 'Қу', 'Сабырлы', 'Көңілді', 'Білгір'], powers = ['Мұз үстінде сырғанайды', 'Қараңғыда көреді', 'Биікке секіреді', 'Жел сөзін түсінеді', 'Кристалды алыстан сезеді'], missions = ['Қарлыкенттің шамдарын жағу', 'Адасқан достарын табу', 'Қысқы орманды қорғау']
const bgs = [{ n: 'Ақ қар', c: '#FFFFFF' }, { n: 'Түнгі аспан', c: '#10205C' }]

const toDemo = (ns: DNode[]): DemoAction[] => ns.slice(0, 3).flatMap((n): DemoAction[] => {
  const tool = n.type === 'ellipse' ? (Math.abs(n.w - n.h) < 3 ? 'circle' : 'ellipse') : n.type === 'path' ? 'pencil' : n.type
  if (n.type === 'path' || n.type === 'line') return [{ a: 'ui', target: `tool-${tool}` }, { a: 'stroke', pts: absPts(n), stroke: n.stroke ?? '#10205C', sw: n.sw }]
  if (n.type === 'polygon') return [{ a: 'ui', target: 'tool-polygon' }, ...absPts(n).slice(0, 4).map((at): DemoAction => ({ a: 'tap', at }))]
  return [{ a: 'ui', target: `tool-${tool}` }, { a: 'drag', node: n }]
})
/** Боялған пиксельдердің қанша үлесі фоннан айқын ажырайды */
async function visible(nodes: DNode[], bg: string) {
  const c = await svgToCanvas(docSvg(nodes, 120), 120, 120), d = c.getContext('2d')!.getImageData(0, 0, 120, 120).data
  let all = 0, ok = 0
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { all++; if (contrast(`#${[d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`, bg) > 2) ok++ }
  return all ? ok / all : 0
}

export default function SpritePage() {
  const { hero, loaded } = useHero()
  const [edit, setEdit] = useState(false)
  // Сақталған сәтте құттықтау экраны жабылып қалмауы үшін режим есте тұрады
  useEffect(() => { if (loaded && !hero.ready) setEdit(true) }, [loaded, hero.ready])
  if (!loaded) return <Loading />
  return hero.ready && !edit ? <HeroCard onEdit={() => { void useHero.getState().save({ step: 1 }); setEdit(true) }} /> : <Maker onClose={() => setEdit(false)} />
}
function HeroCard({ onEdit }: { onEdit: () => void }) {
  const { hero } = useHero(), [ask, setAsk] = useState(false)
  return <div className="page"><div className="mb-6 flex items-center gap-3"><Link to="/home" className="icon-btn" aria-label="Басты бетке оралу"><ArrowLeft /></Link><h1 className="text-4xl">Менің кейіпкерім</h1></div><div className="grid overflow-hidden rounded-[28px] bg-ice md:grid-cols-2">
    <div className="checker grid min-h-[340px] place-items-center p-6"><HeroImage className="max-h-[360px] w-full" /></div>
    <div className="p-7"><h2 className="text-4xl text-royal">{hero.name}</h2><dl className="mt-5 grid gap-4 text-lg">{[['Мінезі', hero.personality], ['Ерекше қабілеті', hero.power], ['Мақсаты', hero.mission]].map(([k, v]) => <div key={k}><dt className="font-bold text-mute">{k}</dt><dd className="font-extrabold">{v}</dd></div>)}</dl>
      <div className="mt-7 flex flex-wrap gap-3"><Link to="/lab" className="btn btn-primary">Деңгейлерге шығу<ArrowRight size={20} /></Link><button className="btn btn-soft" onClick={onEdit}><Pencil size={19} />Өзгерту</button><button className="btn btn-soft" onClick={() => hero.sprite && download(hero.sprite.url, `${hero.name || 'keiipker'}.png`)}><Download size={19} />PNG жүктеу</button></div>
      <button className="btn btn-ghost mt-4 !px-0" onClick={() => setAsk(true)}>Басынан жаңа кейіпкер салу</button></div></div>
    <Confirm open={ask} onClose={() => setAsk(false)} title="Жаңа кейіпкер саламыз ба?" text={`${hero.name} суреті өшіп, орнына жаңасын саласың. Деңгейдегі нәтижелерің қалады.`} yes="Иә, жаңадан саламын" onYes={() => void useHero.getState().save({ nodes: [], sprite: null, ready: false, step: 0, name: '', personality: '', power: '', mission: '', concept: '' })} /></div>
}

function Maker({ onClose }: { onClose: () => void }) {
  const nav = useNavigate(), { hero, save } = useHero(), { settings, completeActivity } = useApp()
  const i = Math.min(hero.step, steps.length - 1), st = steps[i]
  const editor = useMemo(() => createEditor(useHero.getState().hero.nodes), [])
  const nodes = useStore(editor, (s) => s.nodes)
  const [demo, setDemo] = useState(false), [msg, setMsg] = useState<string | null>(null), [emo, setEmo] = useState('happy'), [won, setWon] = useState(false), [round, setRound] = useState(0)
  const n = useNarration(`s-${i + 1}`), base = useRef(nodes.length)
  const tpl = template(hero.concept), guided = hero.mode === 'guided' && hero.concept !== 'own'
  const drawing = ['draw', 'emotion', 'color', 'contrast', 'clear'].includes(st.kind)
  const face = tpl?.parts.face.length ? Math.max(...tpl.parts.face.map((f) => f.y + f.h)) - 14 : 280
  const guide = !guided ? [] : st.kind === 'draw' && st.part ? tpl?.parts[st.part] ?? [] : st.kind === 'emotion' ? emotions.find((e) => e.id === emo)!.nodes(face) : []
  const actions = useMemo(() => toDemo(guide), [guide.map((g) => g.id).join()]) // eslint-disable-line
  const t = useClock(demo, settings.speed, round)
  const frame = demo ? demoAt(actions, nodes, t) : null
  useEffect(() => { if (frame?.done) setDemo(false) }, [frame?.done])
  useEffect(() => { base.current = editor.getState().nodes.length; setMsg(null); setDemo(guided && st.kind === 'draw' && !!st.part && !!tpl?.parts[st.part].length && editor.getState().nodes.length < 12 && !hero.ready); setRound((r) => r + 1); editor.getState().set({ sel: [] }) }, [i]) // eslint-disable-line

  // Автосақтау: сурет те, спрайт та бірге жаңарады
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), dirty = useRef(false)
  const flush = useCallback(async () => {
    clearTimeout(timer.current); if (!dirty.current) return
    dirty.current = false
    const ns = editor.getState().nodes
    await save({ nodes: ns })
    if (useHero.getState().hero.ready) { const s = await makeSprite(ns); if (s) await save({ sprite: s }) }
  }, [editor, save])
  useEffect(() => { if (nodes === useHero.getState().hero.nodes) return; dirty.current = true; clearTimeout(timer.current); timer.current = setTimeout(() => void flush(), 700) }, [nodes, flush])
  useEffect(() => () => { void flush() }, [flush])

  const go = (k: number) => { void save({ step: Math.max(0, Math.min(steps.length - 1, k)) }); sfx('tap') }
  const next = async (skip = false) => {
    if (st.kind === 'concept' && !hero.concept) return setMsg('Алдымен бір кейіпкерді таңда.')
    if (st.kind === 'draw' && !skip && editor.getState().nodes.length <= base.current && !hero.ready) return setMsg(nodes.length ? 'Бұл бөлік әлі салынбады. Керек болмаса, «Бұл бөлік керек емес» батырмасын бас.' : 'Алдымен бір пішін сал. Құралды таңда да, қағаздың үстінде сүйре.')
    if (drawing && !editor.getState().nodes.length) return setMsg('Қағаз бос тұр. Кейіпкеріңнің денесін сал.')
    if (st.kind === 'name' && !hero.name.trim()) return setMsg('Кейіпкеріңе ат қой.')
    if (st.kind === 'profile' && (!hero.personality || !hero.power || !hero.mission)) return setMsg('Үш сұраққа да жауап таңда.')
    if (st.kind === 'clear' || st.kind === 'contrast') await flush()
    go(i + 1)
  }
  const finish = async () => {
    const ns = editor.getState().nodes, s = await makeSprite(ns)
    if (!s) return setMsg('Сурет бос болып тұр. Денесі мен басын сал.')
    await save({ nodes: ns, sprite: s, ready: true, step: 0 })
    completeActivity('sprite', { xp: 60, crystals: 4 }); sfx('win'); setWon(true)
  }
  if (won) return <div className="grid min-h-dvh place-items-center bg-navy p-5 text-center text-white"><Celebrate /><div><HeroImage className="mx-auto h-64 w-64" /><h1 className="mt-4 text-4xl sm:text-5xl">{hero.name} саяхатқа дайын!</h1><p className="mx-auto mt-3 max-w-md text-lg text-[#c9d6fa]">Бұл кейіпкер барлық деңгейде сенің командаңды орындайды.</p><div className="mt-7 flex flex-wrap justify-center gap-3"><button className="btn btn-lamp" onClick={() => nav('/home')}>Бүгінгі бетке оралу</button><button className="btn btn-soft" onClick={() => { setWon(false); onClose() }}>Кейіпкерімді көру</button></div></div></div>

  return <div className="flex h-dvh flex-col bg-ice">
    <header className="flex items-center gap-3 bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => { void flush(); hero.ready ? onClose() : nav('/home') }} aria-label="Шығу"><X /></button>
      <div className="flex min-w-0 flex-1 gap-1">{steps.map((s, k) => <button key={s.title} disabled={k > i && !hero.ready} onClick={() => go(k)} title={s.title} aria-label={`${k + 1}. ${s.title}`} aria-current={k === i ? 'step' : undefined} className="flex h-9 min-w-0 flex-1 items-center"><i className={`h-3 w-full rounded-full ${k === i ? 'bg-lamp ring-2 ring-[#d99f12]' : k < i || hero.ready ? 'bg-good' : 'bg-[#d3dff6]'}`} /></button>)}</div>
      {hero.concept && hero.concept !== 'own' && <div className="flex rounded-2xl bg-ice p-1 text-sm font-bold">{(['guided', 'free'] as const).map((m) => <button key={m} aria-pressed={hero.mode === m} onClick={() => { void save({ mode: m }); setDemo(false) }} className={`min-h-9 rounded-xl px-3 ${hero.mode === m ? 'bg-white shadow-sm' : 'text-mute'}`}>{m === 'guided' ? 'Көмекпен' : 'Еркін'}</button>)}</div>}</header>
    <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6"><div className={`mx-auto max-w-[1280px] ${st.kind === 'draw' ? 'lg:[--board-chrome:325px]' : st.kind === 'contrast' ? 'lg:[--board-chrome:490px]' : 'lg:[--board-chrome:395px]'}`}><h1 className="mb-3 text-center text-2xl sm:text-3xl">{st.title}</h1>
      {st.kind === 'emotion' && <div className="mb-3 flex flex-wrap justify-center gap-2">{emotions.map((e) => <button key={e.id} aria-pressed={emo === e.id} onClick={() => setEmo(e.id)} className={`flex items-center gap-2 rounded-2xl border-[3px] bg-white px-3 py-1.5 font-extrabold ${emo === e.id ? 'border-royal' : 'border-transparent'}`}><svg viewBox="180 150 240 240" className="w-11" aria-hidden><circle cx="300" cy="270" r="112" fill="#FFC93C" /><circle cx="262" cy="244" r="13" fill="#10205C" /><circle cx="338" cy="244" r="13" fill="#10205C" /><Shapes nodes={e.nodes(290)} /></svg>{e.title}</button>)}</div>}
      {st.kind === 'color' && tpl && <div className="mb-3 flex flex-wrap items-center justify-center gap-2 font-bold">{guided ? 'Ұсынылған түстер:' : 'Идея керек пе?'}{tpl.colors.map((c) => <button key={c} aria-label={`Түс ${c}`} onClick={() => editor.getState().set({ fill: c, noFill: false, tool: 'fill' })} className="h-10 w-10 rounded-full border-2 border-[#b9c7e8]" style={{ background: c }} />)}</div>}
      {st.kind === 'contrast' && <ContrastCheck nodes={nodes} editor={editor} />}{st.kind === 'clear' && <ClearCheck nodes={nodes} editor={editor} />}
      {drawing && <DrawBoard editor={editor} guide={demo ? guide : guide} demo={frame} highlight={guided && !demo && nodes.length <= base.current && actions[0]?.a === 'ui' ? actions[0].target : null} />}
      {st.kind === 'concept' && <div className="mx-auto max-w-4xl"><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{templates.map((k) => <button key={k.id} aria-pressed={hero.concept === k.id} onClick={() => { void save({ concept: k.id, mode: k.id === 'own' ? 'free' : hero.mode }); sfx('place'); setMsg(null) }} className={`rounded-[24px] border-4 bg-white p-3 text-center ${hero.concept === k.id ? 'border-royal' : 'border-transparent hover:border-line'}`}>
        <svg viewBox="0 0 600 600" className="mx-auto w-full max-w-36" aria-hidden>{k.id === 'own' ? <text x="300" y="400" textAnchor="middle" fontSize="330" fontWeight="900" fill="#1F41BC">?</text> : <Shapes nodes={wholeTemplate(k.id)} prefix="k" />}</svg><b className="block text-lg">{k.title}</b><span className="text-sm text-mute">{k.hint}</span></button>)}</div>
        <p className="mt-4 text-center font-bold text-mute">Үлгі – тек бағыт. Сызықтарын өзің саласың, қалағаныңша өзгерте аласың.</p></div>}
      {st.kind === 'name' && <div className="mx-auto max-w-md rounded-[26px] bg-white p-6 text-center"><Live nodes={nodes} /><label className="mt-4 block text-left font-bold">Кейіпкердің аты<input className="field mt-1 text-xl" maxLength={18} value={hero.name} autoFocus onChange={(e) => void save({ name: e.target.value })} placeholder="Мысалы, Қарбол" /></label><p className="mt-2 text-left text-sm text-mute">Өз аты-жөніңді жазудың қажеті жоқ.</p></div>}
      {st.kind === 'profile' && <div className="mx-auto grid max-w-3xl gap-5 rounded-[26px] bg-white p-6">{([['Мінезі қандай?', 'personality', traits], ['Ерекше қабілеті?', 'power', powers], ['Мақсаты не?', 'mission', missions]] as const).map(([q, k, o]) => <fieldset key={k}><legend className="mb-2 text-lg font-extrabold">{q}</legend><div className="flex flex-wrap gap-2">{o.map((v) => <button key={v} aria-pressed={hero[k] === v} onClick={() => { void save({ [k]: v }); sfx('tap') }} className={`min-h-11 rounded-2xl border-2 px-4 font-bold ${hero[k] === v ? 'border-royal bg-royal text-white' : 'border-line hover:border-royal'}`}>{v}</button>)}</div></fieldset>)}</div>}
      {st.kind === 'stage' && <Stage nodes={nodes} />}
      {st.kind === 'save' && <div className="mx-auto max-w-lg rounded-[26px] bg-white p-7 text-center"><Live nodes={nodes} /><h2 className="mt-3 text-3xl text-royal">{hero.name}</h2><p className="mt-2 font-bold">{hero.personality} · {hero.power}</p><p className="text-mute">{hero.mission}</p><button className="btn btn-good mt-6 w-full text-lg" onClick={finish} data-testid="save-hero"><Check />Кейіпкерімді сақтау</button></div>}
      {msg && <p role="status" className="mx-auto mt-4 max-w-xl rounded-2xl bg-warn-soft px-4 py-3 text-center font-bold text-warn">{msg}</p>}
    </div></main>
    <footer className="border-t-2 border-line bg-white px-3 py-2.5 sm:px-6"><div className="mx-auto grid max-w-[1280px] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto]"><Narrator n={n} />
      <div className="flex flex-wrap justify-end gap-2"><button className="btn btn-soft !px-3" disabled={!i} onClick={() => go(i - 1)} aria-label="Алдыңғы қадам"><ArrowLeft size={20} /></button>
        {guided && actions.length > 0 && drawing && <button className="btn btn-soft" onClick={() => { setDemo(!demo); setRound((r) => r + 1) }}><Eye size={20} />{demo ? 'Өзім саламын' : 'Қалай салу керек?'}</button>}
        {st.kind === 'draw' && !hero.ready && i > 1 && <button className="btn btn-ghost" onClick={() => void next(true)}>Бұл бөлік керек емес</button>}
        {st.kind !== 'save' && <button className="btn btn-primary" onClick={() => void next()} data-testid="next">Келесі<ArrowRight size={20} /></button>}</div></div></footer>
  </div>
}
const Live = ({ nodes }: { nodes: DNode[] }) => <svg viewBox="0 0 600 600" className="checker mx-auto w-56 rounded-[22px]" role="img" aria-label="Кейіпкерің"><Shapes nodes={nodes} prefix="l" /></svg>
function ContrastCheck({ nodes, editor }: { nodes: DNode[]; editor: ReturnType<typeof createEditor> }) {
  const [v, setV] = useState<number[]>([])
  useEffect(() => { let ok = true; const t = setTimeout(() => void Promise.all(bgs.map((b) => visible(nodes, b.c))).then((r) => ok && setV(r)), 250); return () => { ok = false; clearTimeout(t) } }, [nodes])
  const outline = () => editor.getState().commit(nodes.map((n) => (n.type !== 'group' && isClosed(n) && n.w * n.h > 9000 && !n.stroke ? { ...n, stroke: '#1F41BC', sw: 8 } : n)), 'outline')
  return <div className="mb-3 flex flex-wrap items-center justify-center gap-3">{bgs.map((b, i) => <div key={b.n} className="flex items-center gap-3 rounded-[20px] border-2 border-line bg-white p-2 pr-4"><svg viewBox="0 0 600 600" className="w-24 rounded-2xl border border-line" style={{ background: b.c }} aria-hidden><Shapes nodes={nodes} prefix={`q${i}`} /></svg><div><b>{b.n}</b><p className={`font-bold ${v[i] > 0.3 ? 'text-good' : 'text-warn'}`}>{v[i] === undefined ? 'Тексеріліп жатыр…' : v[i] > 0.3 ? 'Анық көрінеді' : 'Нашар көрінеді'}</p></div></div>)}
    {v.some((k) => k <= 0.3) && <button className="btn btn-lamp" onClick={outline}>Жиегіне көк сызық қосу</button>}</div>
}
function ClearCheck({ nodes, editor }: { nodes: DNode[]; editor: ReturnType<typeof createEditor> }) {
  const big = nodes.find((n) => { const b = bbox(n); return n.fill && b.w > 520 && b.h > 520 })
  return <div className={`mx-auto mb-3 flex max-w-2xl flex-wrap items-center justify-center gap-3 rounded-2xl px-4 py-3 text-center font-bold ${big ? 'bg-warn-soft text-warn' : 'bg-good-soft text-good'}`}>{big ? <>Кейіпкердің артында үлкен пішін қалыпты. Ойында ол да көрінеді.<button className="btn btn-lamp" onClick={() => editor.getState().set({ tool: 'select', sel: [big.id] })}>Соны таңдап көрсету</button></> : 'Айналасы мөлдір. Тор көрінген жер ойында бос болады.'}</div>
}
function Stage({ nodes }: { nodes: DNode[] }) {
  const [s, setS] = useState<Sprite | null>(null), [p, setP] = useState({ x: 400, y: 0, f: 1 }), v = useRef({ x: 400, y: 0, vy: 0, f: 1 }), keys = useRef(new Set<string>())
  useEffect(() => { void makeSprite(nodes).then(setS) }, [nodes])
  useEffect(() => {
    const kd = (e: KeyboardEvent) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key) && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); keys.current.add(e.key) } }, ku = (e: KeyboardEvent) => keys.current.delete(e.key)
    addEventListener('keydown', kd); addEventListener('keyup', ku)
    let r = 0; const f = () => { const o = v.current, k = keys.current; if (k.has('ArrowLeft')) { o.x -= 6; o.f = -1 } if (k.has('ArrowRight')) { o.x += 6; o.f = 1 } if ((k.has('ArrowUp') || k.has(' ')) && !o.y) o.vy = 15; o.y = Math.max(0, o.y + o.vy); o.vy = o.y ? o.vy - 0.8 : 0; o.x = Math.max(60, Math.min(740, o.x)); setP((q) => (q.x === o.x && q.y === o.y && q.f === o.f ? q : { x: o.x, y: o.y, f: o.f })); r = requestAnimationFrame(f) }
    r = requestAnimationFrame(f); return () => { cancelAnimationFrame(r); removeEventListener('keydown', kd); removeEventListener('keyup', ku) }
  }, [])
  const key = ({ k, t }: { k: string; t: string }) => <button className="btn btn-primary min-w-24 touch-none" onPointerDown={() => keys.current.add(k)} onPointerUp={() => keys.current.delete(k)} onPointerLeave={() => keys.current.delete(k)}>{t}</button>
  return <div className="mx-auto max-w-4xl"><svg viewBox="0 0 800 450" className="fit-scene w-full rounded-[26px]" style={{ ['--scene-chrome' as string]: '410px' }} role="img" aria-label="Кейіпкер сахнада"><Field /><ellipse cx={p.x} cy="410" rx="56" ry="10" fill="#10205C" opacity=".17" />{s && <image href={s.url} x="-90" y="-180" width="180" height="180" preserveAspectRatio="xMidYMax meet" transform={`translate(${p.x} ${412 - p.y}) scale(${p.f} 1)`} />}</svg><div className="mt-4 flex justify-center gap-3">{key({ k: 'ArrowLeft', t: 'Солға' })}{key({ k: 'ArrowUp', t: 'Секір' })}{key({ k: 'ArrowRight', t: 'Оңға' })}</div><p className="mt-3 text-center font-bold text-mute">Пернетақтадағы жебелермен де жүргізуге болады.</p></div>
}
