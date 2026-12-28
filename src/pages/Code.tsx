import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, LocateFixed } from 'lucide-react'
import { fresh as newest } from '@/app/build'
import { codeId, embedded, pull, sync, useCamp } from '@/app/camp'
import { db, newId } from '@/app/db'
import { useHero } from '@/app/store'
import { campDay } from '@/content/camp'
import type { Facts } from '@/content/script'
import type { LabId } from '@/engine/circuit/types'
import { makeStarter, type Starter } from '@/content/starters'
import { Loading } from '@/components/ui'

interface Lab { open: (d: Blob | Starter, changed: () => void) => Promise<void>; save: () => Promise<Blob>; picture: () => Promise<string>; home: () => number; facts: () => Facts | null }
declare global { interface Window { lab?: Lab; labFlush?: () => Promise<boolean>; labFacts?: () => Facts | null; /** Arduino зертханасында жобаны ашу */ labGo?: (id: LabId) => void } }

const shrink = async (url: string) => {
  const img = new Image(); img.src = url; await img.decode()
  const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 240); g.drawImage(img, 0, 0, 320, 240); return c.toDataURL('image/jpeg', 0.8)
}
export const saveBlob = (b: Blob, name: string) => {
  const url = URL.createObjectURL(b), a = document.createElement('a')
  a.href = url; a.download = `${name.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'joba'}.sb3`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000)
}
const plan = (name: string) => {
  const m = /^(camp|home|teacher)-([1-5])(?:-r(\d+))?$/.exec(name), d = m && campDay(+m[2]), again = m?.[3] ? ` (${+m[3] + 1})` : ''
  return d ? { title: (m[1] === 'home' ? d.home.title : d.title) + again, day: m[1] === 'home' ? 0 : d.id } : { title: name === 'my' ? 'Еркін жобам' : 'Жаңа жоба', day: 0 }
}
/** Зертхана: толық блок редакторы. camp-N – эфирдегі жоба, home-N – үй тапсырмасы, my – еркін жұмыс */
export default function Code() {
  const { id = 'my' } = useParams(), [fresh] = useState(newId), loaded = useHero((s) => s.loaded)
  if (id === 'new') return <Navigate to={`/code/${fresh}`} replace />
  return loaded ? <Editor key={id} name={id} /> : <Loading text="Зертхана ашылып жатыр…" />
}
function Editor({ name }: { name: string }) {
  const nav = useNavigate(), id = codeId(name), hero = useHero((s) => s.hero), [title, setTitle] = useState(() => plan(name).title), [state, setState] = useState<'load' | 'ok' | 'bad'>('load'), [note, setNote] = useState('')
  const frame = useRef<HTMLIFrameElement>(null), made = useRef(Date.now()), dirty = useRef(false), timer = useRef(0), chain = useRef<Promise<boolean>>(Promise.resolve(true)), cur = useRef(title); cur.current = title
  const lab = () => frame.current?.contentWindow?.lab

  const write = useCallback(async () => {
    const l = lab(); if (!l || !dirty.current) return true
    dirty.current = false
    try {
      const blob = await l.save(), thumb = await shrink(await l.picture())
      await db.put({ id, name: cur.current.trim() || plan(name).title, createdAt: made.current, updatedAt: Date.now(), thumb, data: { kind: 'scratch', file: blob } })
      setNote('Сақталды'); return true
    } catch (e) { console.error(e); dirty.current = true; setNote('Сақталмады. Жобаңды файл етіп жүктеп ал.'); return false }
  }, [id, name])
  /** Сақтаулар кезекпен жүреді, ескісі жаңасын баспайды */
  const flush = useCallback(() => { clearTimeout(timer.current); return (chain.current = chain.current.then(write)) }, [write])
  const touch = useCallback(() => { dirty.current = true; setNote(''); clearTimeout(timer.current); timer.current = window.setTimeout(() => void flush(), 1500) }, [flush])

  useEffect(() => {
    window.labFlush = flush
    window.labFacts = () => lab()?.facts() ?? null
    const hide = () => { if (document.visibilityState === 'hidden') void flush() }
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { void flush(); e.preventDefault() } }
    document.addEventListener('visibilitychange', hide); addEventListener('beforeunload', warn)
    return () => { delete window.labFlush; delete window.labFacts; clearTimeout(timer.current); document.removeEventListener('visibilitychange', hide); removeEventListener('beforeunload', warn) }
  }, [flush])

  const start = async () => {
    try {
      const l = lab(); if (!l) throw new Error('editor')
      // Басқа компьютерде жаңарған болса, алдымен соны аламыз. Сервер жауап бермесе, осындағы көшірмемен жалғасады
      await pull(id).catch(async (e: unknown) => { if (!(await db.get(id)) && useCamp.getState().remote.some((f) => f.id === id)) throw e })
      const p = await db.get(id).catch(() => undefined)
      if (p?.data.kind === 'scratch') { made.current = p.createdAt; setTitle(p.name); await l.open(p.data.file, touch) }
      else await l.open(await makeStarter(plan(name).day, hero), touch)
      setState('ok')
    } catch (e) { console.error(e); setState('bad') }
  }
  const leave = async () => { if (await flush()) { void sync(); nav(name.startsWith('home-') ? `/task/${name[5]}` : name.startsWith('camp-') ? '/home' : '/projects') } }
  const file = async () => { try { const l = lab(); if (l) saveBlob(await l.save(), title) } catch { setNote('Файл жасалмады. Қайта көр.') } }

  return <div className="flex h-dvh flex-col bg-page">
    <header className={`flex items-center gap-2 bg-white px-3 ${embedded ? 'py-0.5 [&_.btn]:!min-h-10 [&_.btn]:!py-1 [&_.field]:!min-h-10 [&_.field]:!py-1' : 'py-2'}`}><button className="icon-btn embed-hide" onClick={() => void leave()} aria-label="Шығу"><ArrowLeft /></button>
      <input className="field !min-h-11 min-w-0 flex-1 sm:max-w-xs" value={title} maxLength={30} aria-label="Жоба аты" disabled={state !== 'ok'} onChange={(e) => { setTitle(e.target.value); touch() }} />
      <span role="status" className="min-w-0 flex-1 text-sm font-bold text-mute">{note}</span>
      <button className="btn btn-soft !min-h-11" disabled={state !== 'ok'} onClick={() => { const n = lab()?.home() ?? 0; setNote(n ? 'Спрайт ортаға қойылды' : 'Бәрі сахнада тұр. Керек спрайтты төменнен таңдап, қайта бас.') }} title="Спрайт сахнадан шығып кетсе, осыны бас" data-testid="home-sprite"><LocateFixed size={20} /><span className="hidden md:inline">Спрайтты ортаға қою</span></button>
      <button className="btn btn-soft !min-h-11" disabled={state !== 'ok'} onClick={() => void file()} title="Файл етіп жүктеу"><Download size={20} /><span className="hidden md:inline">Файл етіп жүктеу</span></button></header>
    {!embedded && <p className="bg-warn-soft px-4 py-2 text-center font-bold text-warn md:hidden">Зертханада компьютерден жұмыс істеген ыңғайлы.</p>}
    <div className="relative min-h-0 flex-1">
      <iframe ref={frame} src={newest('scratch-editor/index.html')} title="Блок редакторы" allow="autoplay; fullscreen; microphone; camera" className="h-full w-full" onLoad={() => void start()} />
      {state !== 'ok' && <div className="absolute inset-0 grid place-items-center bg-page">{state === 'load' ? <Loading text="Зертхана ашылып жатыр…" /> : <div className="p-6 text-center"><h1 className="text-3xl">Зертхана ашылмады</h1><p className="my-3 text-lg text-mute">Интернетті тексеріп, бетті қайта жүктеп көр. Жобаң өшкен жоқ.</p><button className="btn btn-primary" onClick={() => location.reload()}>Қайта жүктеу</button></div>}</div>}
    </div></div>
}
