import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, GraduationCap, Save, X } from 'lucide-react'
import { useStore } from 'zustand'
import { db, newId } from '@/app/db'
import { useApp } from '@/app/store'
import { toolDemos } from '@/content/toolDemos'
import { demoAt } from '@/engine/drawing/demo'
import { DrawBoard } from '@/engine/drawing/DrawBoard'
import { createEditor } from '@/engine/drawing/store'
import { download, makeSprite } from '@/engine/drawing/raster'
import { useClock } from '@/engine/lesson/LessonPlayer'
import { Empty, Loading } from '@/components/ui'

export default function Studio() {
  const { id } = useParams(), nav = useNavigate(), speed = useApp((s) => s.settings.speed)
  const editor = useMemo(() => createEditor(), []), nodes = useStore(editor, (s) => s.nodes)
  const [name, setName] = useState('Жаңа сурет'), [state, setState] = useState<'load' | 'ok' | 'none'>(id ? 'load' : 'ok'), [note, setNote] = useState(''), [help, setHelp] = useState(false), [demo, setDemo] = useState<string | null>(null), [round, setRound] = useState(0)
  const meta = useRef<{ id: string; createdAt: number } | null>(null), saved = useRef(nodes), nm = useRef(name); nm.current = name
  useEffect(() => { if (!id || meta.current?.id === id) return; db.get(id).then((p) => { if (p?.data.kind !== 'drawing') return setState('none'); editor.getState().load(p.data.nodes); saved.current = p.data.nodes; meta.current = p; setName(p.name); setState('ok') }).catch(() => setState('none')) }, [id, editor])
  const save = useCallback(async (quiet = false) => {
    const ns = editor.getState().nodes
    if (!ns.length) { if (!quiet) setNote('Қағаз бос. Алдымен бірдеңе сал.'); return }
    try {
      const sp = await makeSprite(ns, 300), now = Date.now(); meta.current ??= { id: newId(), createdAt: now }
      await db.put({ id: meta.current.id, createdAt: meta.current.createdAt, name: nm.current.trim() || 'Атаусыз сурет', updatedAt: now, thumb: sp?.url ?? '', data: { kind: 'drawing', nodes: ns } })
      saved.current = ns; setNote('Сақталды'); if (!id && !quiet) nav(`/studio/${meta.current.id}`, { replace: true })
    } catch { setNote('Сақталмады. Браузерде орын жетпеуі мүмкін.') }
  }, [editor, id, nav])
  // Бір рет сақталған жоба әрі қарай өзі сақталады
  useEffect(() => { if (nodes === saved.current) return; setNote(''); if (!meta.current) return; const t = setTimeout(() => void save(true), 1500); return () => clearTimeout(t) }, [nodes, save])
  useEffect(() => () => { if (editor.getState().nodes !== saved.current && editor.getState().nodes.length) void save(true) }, [editor, save])
  const d = toolDemos.find((x) => x.id === demo), t = useClock(!!d, speed, `${demo}${round}`), frame = d ? demoAt(d.actions, d.seed, t) : null
  useEffect(() => { if (frame?.done) { const k = setTimeout(() => setRound((r) => r + 1), 900); return () => clearTimeout(k) } }, [frame?.done])
  if (state === 'load') return <Loading text="Сурет ашылып жатыр…" />
  if (state === 'none') return <div className="page"><Empty pic="house" title="Бұл сурет табылмады" text="Ол өшірілген болуы мүмкін."><button className="btn btn-primary" onClick={() => nav('/projects')}>Жобаларыма оралу</button></Empty></div>
  const png = async () => { const s = await makeSprite(editor.getState().nodes, 1000); s ? download(s.url, `${name || 'suret'}.png`) : setNote('Қағаз бос. Алдымен бірдеңе сал.') }
  return <div className="min-h-dvh bg-page"><header className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => nav('/projects')} aria-label="Жобаларыма оралу"><ArrowLeft /></button><input className="field !min-h-11 !w-auto min-w-0 flex-1 sm:max-w-xs" value={name} maxLength={30} aria-label="Сурет аты" onChange={(e) => { setName(e.target.value); setNote('') }} />
    <span role="status" className="min-w-20 text-sm font-bold text-mute">{note}</span><div className="ml-auto flex gap-2"><button className={`btn btn-soft !min-h-11 ${help ? '!bg-[var(--press)] !text-white' : ''}`} onClick={() => { setHelp(!help); setDemo(null) }}><GraduationCap size={21} /><span className="hidden sm:inline">Құралдар көмекшісі</span></button><button className="btn btn-soft !min-h-11" onClick={png}><Download size={20} /><span className="hidden sm:inline">PNG</span></button><button className="btn btn-primary !min-h-11" onClick={() => void save()}><Save size={20} />Сақтау</button></div></header>
    {help && <div className="border-b-2 border-line bg-[#fff6d9] px-3 py-3"><div className="mx-auto max-w-[1280px]"><div className="flex flex-wrap gap-1.5">{toolDemos.map((x) => <button key={x.id} aria-pressed={demo === x.id} onClick={() => { setDemo(x.id); setRound((r) => r + 1) }} className={`min-h-10 rounded-xl px-3 text-[15px] font-bold ${demo === x.id ? 'bg-royal text-white' : 'bg-white'}`}>{x.title}</button>)}</div>{d ? <p className="mt-2 flex items-center gap-2 text-lg font-bold">{d.text}<button className="btn btn-lamp !min-h-10" onClick={() => setDemo(null)}><X size={18} />Өзім байқап көремін</button></p> : <p className="mt-2 font-bold text-mute">Құралды таңда: меңзер қалай істеу керегін көрсетеді. Суретің өзгермейді.</p>}</div></div>}
    <div className="mx-auto max-w-[1280px] p-3 pb-24 sm:p-5"><DrawBoard editor={editor} demo={frame} /></div></div>
}
