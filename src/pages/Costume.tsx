import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Pause, Play, RotateCcw, X } from 'lucide-react'
import { useStore } from 'zustand'
import { useApp, useHero } from '@/app/store'
import { DrawBoard } from '@/engine/drawing/DrawBoard'
import { bbox, type DNode } from '@/engine/drawing/nodes'
import { makePair } from '@/engine/drawing/raster'
import { createEditor } from '@/engine/drawing/store'
import { Empty, Loading, Shapes } from '@/components/ui'
import { sfx } from '@/engine/sfx'

const same = (a: DNode[], b: DNode[]) => JSON.stringify(a) === JSON.stringify(b)
/** Қанша бөлігі өзгерген: бәрі өзгерсе, кейіпкер басқа біреуге айналып кетеді */
const kept = (a: DNode[], b: DNode[]) => a.filter((n) => { const m = b.find((x) => x.id === n.id); if (!m) return false; const p = bbox(n), q = bbox(m); return Math.hypot(p.x - q.x, p.y - q.y) < 90 }).length / Math.max(1, a.length)
export default function Costume() {
  const { hero, loaded } = useHero()
  if (!loaded) return <Loading />
  return hero.ready ? <Draw /> : <div className="page"><Empty pic="mitten" title="Алдымен кейіпкеріңді сал" text="Екінші костюм сенің өз кейіпкеріңнен жасалады. Ол 1-күні салынады."><Link to="/sprite" className="btn btn-primary">Кейіпкер салуға өту</Link></Empty></div>
}
function Draw() {
  const nav = useNavigate(), { hero, save } = useHero(), { completeActivity, settings } = useApp()
  const first = useMemo(() => useHero.getState().hero.nodes, []), editor = useMemo(() => createEditor(useHero.getState().hero.walk?.nodes ?? first), [first]), nodes = useStore(editor, (s) => s.nodes)
  const [f, setF] = useState(0), [on, setOn] = useState(!settings.reducedMotion), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => { if (!on) return; const t = setInterval(() => setF((x) => 1 - x), 260); return () => clearInterval(t) }, [on])
  useEffect(() => setMsg(''), [nodes])
  const finish = async () => {
    const ns = editor.getState().nodes
    if (same(ns, first)) { sfx('retry'); return setMsg('Екі костюм әлі бірдей. Аяғын не қолын таңдап, сәл жылжыт.') }
    if (kept(first, ns) < 0.4) { sfx('retry'); return setMsg('Кейіпкер тым қатты өзгеріп кетті. Бірнеше бөлігін ғана жылжыт, қалғаны орнында тұрсын.') }
    setBusy(true)
    try { const p = await makePair(first, ns); if (!p || !hero.sprite) throw new Error('pair'); await save({ walk: { nodes: ns, ...p, src: hero.sprite.url } }); completeActivity('costume', { xp: 40, crystals: 3 }); sfx('win'); nav('/maker/my?day=2') } catch { setBusy(false); setMsg('Костюм сақталмады. Тағы бір рет басып көр.') }
  }
  return <div className="min-h-dvh bg-page"><header className="flex items-center gap-3 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => nav('/home')} aria-label="Шығу"><X /></button><h1 className="min-w-0 flex-1 text-base leading-tight sm:text-2xl">Екінші костюм</h1><button className="btn btn-primary !min-h-11" disabled={busy} data-testid="costume-done" onClick={() => void finish()}>Костюм дайын<ArrowRight size={20} /></button></header>
    <main className="mx-auto max-w-[1280px] p-3 pb-24 sm:p-5"><section className="mb-4 grid items-center gap-4 card p-4 sm:grid-cols-[116px_minmax(0,1fr)]"><svg viewBox="0 0 600 600" className="mx-auto w-28 rounded-2xl bg-[#cfe0fb]" role="img" aria-label="Анимацияның алдын ала көрінісі"><Shapes nodes={f ? nodes : first} prefix="c" /></svg>
      <div><h2 className="text-xl">Жүріс екі суреттен шығады</h2><p className="mt-1 text-lg">{hero.name} көшірмесі дайын тұр. Аяғын басып таңда да, сәл жылжыт немесе бұр. Қолын да қимылдатып көр. Пунктир сызық бастапқы орнын көрсетеді.</p><div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-soft !min-h-11" onClick={() => { if (on) setOn(false); else setOn(true) }}>{on ? <Pause size={19} /> : <Play size={19} />}{on ? 'Анимацияны тоқтату' : 'Анимацияны көру'}</button><button className="btn btn-soft !min-h-11" onClick={() => editor.getState().load(first)}><RotateCcw size={19} />Бастапқы қалпына келтіру</button></div></div></section>
      {msg && <p role="status" className="mb-3 rounded-2xl bg-warn-soft px-4 py-3 text-lg font-bold text-warn">{msg}</p>}<div className="lg:[--board-chrome:440px]"><DrawBoard editor={editor} guide={first} /></div></main></div>
}
