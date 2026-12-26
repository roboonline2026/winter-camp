import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Gamepad2, Hammer, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { db } from '@/app/db'
import { useHero } from '@/app/store'
import type { Project } from '@/app/types'
import { FRAME } from '@/content/backgrounds'
import { type DNode, docSvg } from '@/engine/drawing/nodes'
import { download, makeSprite, svgToCanvas } from '@/engine/drawing/raster'
import { Confirm, Empty, HeroImage, Loading, Modal } from '@/components/ui'

const kinds = { drawing: 'Сурет', pixel: 'Пиксель сурет', level: 'Деңгей', background: 'Фон', game: 'Ойын' }
const bgPng = async (ns: DNode[]) => (await svgToCanvas(docSvg(ns, 1200, FRAME), 1200, 900)).toDataURL('image/png')
export default function Projects() {
  const nav = useNavigate(), { hero } = useHero(), [list, setList] = useState<Project[] | null>(null), [err, setErr] = useState(false), [del, setDel] = useState<Project | null>(null), [ren, setRen] = useState<Project | null>(null), [f, setF] = useState<keyof typeof kinds | 'all'>('all')
  const load = () => db.list().then(setList).catch(() => { setErr(true); setList([]) })
  useEffect(() => { void load() }, [])
  if (!list) return <Loading />
  const shown = list.filter((p) => f === 'all' || p.data.kind === f)
  const png = async (p: Project) => download(p.data.kind === 'drawing' ? (await makeSprite(p.data.nodes, 1000))?.url ?? p.thumb : p.data.kind === 'background' ? await bgPng(p.data.nodes) : p.thumb, `${p.name}.png`)
  return <div className="page"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-4xl">Жобаларым</h1><div className="flex flex-wrap gap-2"><Link to="/studio" className="btn btn-primary"><Plus size={20} />Жаңа сурет</Link><Link to="/creator" className="btn btn-soft"><Hammer size={20} />Жаңа деңгей</Link><Link to="/maker/new" className="btn btn-soft"><Gamepad2 size={20} />Жаңа ойын</Link></div></div>
    {err && <p className="mb-4 rounded-2xl bg-warn-soft p-4 font-bold text-warn">Браузер жобаларды аша алмады. Жеке режимде (инкогнито) отырсаң, кәдімгі терезеден кіріп көр.</p>}
    {hero.ready && <Link to="/sprite" className="mb-5 flex items-center gap-5 rounded-[26px] bg-royal p-5 text-white"><HeroImage className="h-24 w-24" /><span className="flex-1"><b className="block text-2xl">{hero.name}</b>Менің ойын кейіпкерім</span><Pencil /></Link>}
    {list.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{(['all', 'game', 'background', 'drawing', 'pixel', 'level'] as const).filter((k) => k === 'all' || list.some((p) => p.data.kind === k)).map((k) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)} className={`min-h-11 rounded-2xl px-4 font-extrabold ${f === k ? 'bg-navy text-white' : 'bg-ice'}`}>{k === 'all' ? 'Бәрі' : kinds[k]}</button>)}</div>}
    {!shown.length ? <Empty pic="mitten" title="Мұнда әлі жоба жоқ" text="Студияда сурет сал немесе өз деңгейіңді құрастыр. Бәрі осында жиналады." /> :
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4">{shown.map((p) => { const open = p.data.kind === 'drawing' ? `/studio/${p.id}` : p.data.kind === 'level' ? `/creator/${p.id}` : p.data.kind === 'game' ? `/maker/${p.id}` : p.data.kind === 'background' ? (p.id === 'my-world' ? '/world' : `/world/${p.id}`) : null; return <li key={p.id} className="overflow-hidden rounded-[24px] bg-ice"><button className="checker grid h-44 w-full place-items-center p-3" disabled={!open} onClick={() => open && nav(open)} aria-label={`«${p.name}» жобасын ашу`}><img src={p.thumb} alt="" className="h-[152px] w-full object-contain" style={{ imageRendering: p.data.kind === 'pixel' || p.data.kind === 'level' ? 'pixelated' : 'auto' }} /></button>
        <div className="p-3"><b className="block truncate text-lg">{p.name}</b><span className="text-sm text-mute">{kinds[p.data.kind]}{p.data.kind === 'level' && p.data.level.solved ? ' · өтілді' : ''}</span><div className="mt-2 flex gap-1">{p.data.kind === 'game' && <button className="icon-btn !text-good" onClick={() => nav(`/play/${p.id}`)} aria-label={`«${p.name}» ойынын ойнау`} title="Ойнау"><Play size={19} /></button>}<button className="icon-btn" onClick={() => setRen(p)} aria-label={`«${p.name}» атын өзгерту`} title="Атын өзгерту"><Pencil size={19} /></button><button className="icon-btn" onClick={() => void png(p)} aria-label={`«${p.name}» суретін жүктеу`} title="PNG жүктеу"><Download size={19} /></button><button className="icon-btn ml-auto !text-[#c93a30]" onClick={() => setDel(p)} aria-label={`«${p.name}» жобасын өшіру`} title="Өшіру"><Trash2 size={19} /></button></div></div></li> })}</ul>}
    <Confirm open={!!del} onClose={() => setDel(null)} title="Жобаны өшіреміз бе?" text={`«${del?.name}» біржола өшеді. Оны қайтару мүмкін емес.`} yes="Иә, өшіру" onYes={() => { if (del) void db.remove(del.id).then(load) }} />
    <Modal open={!!ren} onClose={() => setRen(null)} title="Атын өзгерту">{ren && <form onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('n')?.toString().trim(); if (v) void db.put({ ...ren, name: v, data: ren.data.kind === 'game' ? { kind: 'game', doc: { ...ren.data.doc, title: v } } : ren.data }).then(load); setRen(null) }}><input name="n" className="field" defaultValue={ren.name} maxLength={30} autoFocus aria-label="Жаңа аты" /><button className="btn btn-primary mt-4 w-full">Сақтау</button></form>}</Modal></div>
}
