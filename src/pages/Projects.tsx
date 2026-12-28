import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Hammer, Pencil, Play, Plus, Trash2, Upload } from 'lucide-react'
import { db, newId } from '@/app/db'
import { useHero } from '@/app/store'
import type { Project } from '@/app/types'
import { FRAME } from '@/content/backgrounds'
import { type DNode, docSvg } from '@/engine/drawing/nodes'
import { download, makeSprite, svgToCanvas } from '@/engine/drawing/raster'
import { codeId, dropFile, pull, useCamp, TEACHER } from '@/app/camp'
import { saveBlob } from './Code'
import { Confirm, Empty, HeroImage, Loading, Modal } from '@/components/ui'

const kinds = { drawing: 'Сурет', pixel: 'Пиксель сурет', level: 'Деңгей', background: 'Фон', game: 'Ойын', scratch: 'Зертхана жобасы' }
const bgPng = async (ns: DNode[]) => (await svgToCanvas(docSvg(ns, 1200, FRAME), 1200, 900)).toDataURL('image/png')
export default function Projects() {
  const nav = useNavigate(), { hero } = useHero(), [list, setList] = useState<Project[] | null>(null), [err, setErr] = useState(false), [del, setDel] = useState<Project | null>(null), [ren, setRen] = useState<Project | null>(null), [f, setF] = useState<keyof typeof kinds | 'all'>('all')
  const pick = useRef<HTMLInputElement>(null), [bad, setBad] = useState('')
  const load = () => db.list().then((l) => setList(l.filter((p) => !p.id.startsWith(TEACHER)))).catch(() => { setErr(true); setList([]) })
  const refused = useCamp((s) => s.refused)
  useEffect(() => { void load(); void pull().then(load, () => {}) }, [])
  if (!list) return <Loading />
  const shown = list.filter((p) => f === 'all' || p.data.kind === f)
  /** Компьютердегі .sb3 файлы жаңа жоба болып қосылады */
  const upload = async (file?: File) => {
    if (!file) return
    const head = new Uint8Array(await file.slice(0, 2).arrayBuffer())
    if (head[0] !== 0x50 || head[1] !== 0x4b) return setBad('Бұл жоба файлы емес. Аты .sb3 деп бітетін файлды таңда.')
    const key = newId(), t = Date.now()
    try { await db.put({ id: codeId(key), name: file.name.replace(/\.sb3$/i, '').slice(0, 30) || 'Жоба', createdAt: t, updatedAt: t, thumb: `${import.meta.env.BASE_URL}brand/mark.png`, data: { kind: 'scratch', file } }); nav(`/code/${key}`) } catch { setBad('Файл сақталмады. Браузерде орын жетпеуі мүмкін.') }
  }
  const png = async (p: Project) => download(p.data.kind === 'drawing' ? (await makeSprite(p.data.nodes, 1000))?.url ?? p.thumb : p.data.kind === 'background' ? await bgPng(p.data.nodes) : p.thumb, `${p.name}.png`)
  return <div className="page"><div className="mb-7"><h1 className="mb-7 text-3xl sm:text-4xl">Жобаларым</h1><div className="flex flex-wrap gap-2.5"><Link to="/code/new" className="btn btn-primary"><Plus size={20} />Жаңа жоба</Link><button className="btn btn-soft" onClick={() => pick.current?.click()}><Upload size={20} />Файлдан ашу</button><input ref={pick} type="file" accept=".sb3" hidden data-testid="sb3" onChange={(e) => { setBad(''); void upload(e.target.files?.[0]); e.target.value = '' }} /><Link to="/studio" className="btn btn-soft"><Plus size={20} />Жаңа сурет</Link><Link to="/creator" className="btn btn-soft"><Hammer size={20} />Жаңа деңгей</Link></div></div>
    {bad && <p role="alert" className="mb-4 rounded-2xl bg-warn-soft p-4 font-bold text-warn">{bad}</p>}
    {err && <p className="mb-4 rounded-2xl bg-warn-soft p-4 font-bold text-warn">Браузер жобаларды аша алмады. Жеке режимде (инкогнито) отырсаң, кәдімгі терезеден кіріп көр.</p>}
    {hero.ready && <Link to="/sprite" className="mb-5 flex items-center gap-5 card p-4 text-mute hover:border-[#c3d1ee]"><HeroImage className="h-20 w-20" /><span className="flex-1"><b className="block text-xl text-navy">{hero.name}</b>Менің ойын кейіпкерім</span><Pencil /></Link>}
    {list.length > 0 && <div className="tabs mb-5">{(['all', 'scratch', 'game', 'background', 'drawing', 'pixel', 'level'] as const).filter((k) => k === 'all' || list.some((p) => p.data.kind === k)).map((k) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)} className="tab">{k === 'all' ? 'Бәрі' : kinds[k]}</button>)}</div>}
    {!shown.length ? <Empty pic="mitten" title="Мұнда әлі жоба жоқ" text="Зертханада жоба жаса немесе сурет сал. Бәрі осында жиналады." /> :
      <ul className="grid gap-3">{shown.map((p) => { const open = p.data.kind === 'scratch' ? `/code/${p.id.slice(2)}` : p.data.kind === 'drawing' ? `/studio/${p.id}` : p.data.kind === 'level' ? `/creator/${p.id}` : p.data.kind === 'game' ? `/maker/${p.id}` : p.data.kind === 'background' ? (p.id === 'my-world' ? '/world' : `/world/${p.id}`) : null; return <li key={p.id} className="card flex flex-wrap items-center gap-x-5 gap-y-3 p-4"><button className="checker grid h-[92px] w-[124px] shrink-0 place-items-center rounded-lg p-1.5" disabled={!open} onClick={() => open && nav(open)} aria-label={`«${p.name}» жобасын ашу`}><img src={p.thumb} alt="" className="h-20 w-full object-contain" style={{ imageRendering: p.data.kind === 'pixel' || p.data.kind === 'level' ? 'pixelated' : 'auto' }} /></button>
        <div className="min-w-0 flex-1"><b className="block truncate text-lg">{p.name}</b><span className="text-[15px] text-mute">{kinds[p.data.kind]}{refused[p.id] === p.updatedAt && <b className="block text-warn">Серверге сыймады: файл 5 МБ-тан үлкен немесе жоба тым көп</b>}{p.data.kind === 'level' && p.data.level.solved ? ' · өтілді' : ''}</span></div><div className="flex gap-1.5 max-sm:w-full">{p.data.kind === 'game' && <button className="icon-btn icon-box !text-good" onClick={() => nav(`/play/${p.id}`)} aria-label={`«${p.name}» ойынын ойнау`} title="Ойнау"><Play size={19} /></button>}<button className="icon-btn icon-box" onClick={() => setRen(p)} aria-label={`«${p.name}» атын өзгерту`} title="Атын өзгерту"><Pencil size={19} /></button><button className="icon-btn icon-box" onClick={() => (p.data.kind === 'scratch' ? saveBlob(p.data.file, p.name) : void png(p))} aria-label={`«${p.name}» жүктеу`} title={p.data.kind === 'scratch' ? 'Файл етіп жүктеу' : 'PNG жүктеу'}><Download size={19} /></button><button className="icon-btn icon-box danger-ink" onClick={() => setDel(p)} aria-label={`«${p.name}» жобасын өшіру`} title="Өшіру"><Trash2 size={19} /></button></div></li> })}</ul>}
    <Confirm open={!!del} onClose={() => setDel(null)} title="Жобаны өшіреміз бе?" text={`«${del?.name}» біржола өшеді. Оны қайтару мүмкін емес.`} yes="Иә, өшіру" onYes={() => { if (del) { if (del.data.kind === 'scratch') dropFile(del.id); void db.remove(del.id).then(load) } }} />
    <Modal open={!!ren} onClose={() => setRen(null)} title="Атын өзгерту">{ren && <form onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('n')?.toString().trim(); if (v) void db.put({ ...ren, name: v, updatedAt: Date.now(), data: ren.data.kind === 'game' ? { kind: 'game', doc: { ...ren.data.doc, title: v } } : ren.data }).then(load); setRen(null) }}><input name="n" className="field" defaultValue={ren.name} maxLength={30} autoFocus aria-label="Жаңа аты" /><button className="btn btn-primary mt-4 w-full">Сақтау</button></form>}</Modal></div>
}
