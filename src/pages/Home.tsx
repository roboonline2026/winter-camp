import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Lock, Video } from 'lucide-react'
import { codeId, sync, today, useCamp } from '@/app/camp'
import { camp, type CampDay, labUrl } from '@/content/camp'
import { db } from '@/app/db'
import { useApp } from '@/app/store'
import { Pic } from '@/components/ui'

export const totalStars = (s: { levels: Record<number, { stars: number }> }) => Object.values(s.levels).reduce((a, l) => a + l.stars, 0)

const Part = ({ n, title, ok, children }: { n: number; title: string; ok?: boolean; children: React.ReactNode }) => <section className="grid gap-x-5 gap-y-3 sm:grid-cols-[52px_minmax(0,1fr)]"><span className={`grid h-[52px] w-[52px] place-items-center rounded-2xl text-2xl font-extrabold text-white ${ok ? 'bg-good' : 'bg-royal'}`} aria-hidden>{ok ? <Check strokeWidth={3.6} /> : n}</span><div className="min-w-0"><h2 className="mb-3 text-3xl sm:pt-2">{title}</h2>{children}</div></section>

/** Оқушының басты беті: тек мұғалім ашқан күн */
export function Home() {
  const { open } = useCamp(), name = useApp((s) => s.profile?.nickname), [pick, setPick] = useState<number | null>(null)
  const n = pick && open.includes(pick) ? pick : today(open), d = camp.find((x) => x.id === n), shown = camp.filter((x) => open.includes(x.id))
  if (!d) return <div className="page"><div className="grid justify-items-center gap-3 rounded-[28px] bg-ice px-6 py-14 text-center"><Pic id="snowman" className="w-40" /><h1 className="text-4xl">Сәлем, {name}!</h1><p className="max-w-md text-lg text-mute">Бүгінгі сабақ әлі ашылмады. Мұғалім ашқан кезде осы жерде пайда болады.</p></div></div>
  return <div className="page !max-w-[980px]">
    {shown.length > 1 && <nav className="mb-4 flex flex-wrap gap-2" aria-label="Ашық күндер">{shown.map((x) => <button key={x.id} aria-pressed={x.id === n} onClick={() => setPick(x.id)} className={`min-h-11 rounded-2xl px-5 font-extrabold ${x.id === n ? 'bg-navy text-white' : 'bg-ice text-navy hover:bg-[#e2eafb]'}`}>{x.id}-күн</button>)}</nav>}
    <Day key={n} d={d} />
  </div>
}
function Day({ d }: { d: CampDay }) {
  const [note, setNote] = useState(''), { ended, steps, must, sent, dirty, toggle, send } = useCamp(), done = steps[d.id]?.length ?? 0, ok = must[d.id] ?? [], ready = ended.includes(d.id), all = ok.length === d.home.must.length
  const hand = async () => {
    if (d.lab === 'blocks' && !(await db.get(codeId(`home-${d.id}`)))) return setNote('Алдымен «Өз жобамды ашу» батырмасын басып, жобаңды жаса.')
    setNote(''); send(d.id, true); void sync()
  }
  return <>
    <header className="grid items-center overflow-hidden rounded-[28px] text-white sm:grid-cols-[minmax(0,1fr)_230px]" style={{ background: d.color }}><div className="p-6 sm:p-9"><b className="text-lg">{d.id}-күн</b><h1 className="text-4xl sm:text-5xl">{d.title}</h1><p className="mt-3 text-xl font-bold">{d.result}</p></div><Pic id={d.pic} className="m-5 hidden w-48 rounded-[22px] bg-[#cfe0fb] p-3 sm:block" /></header>
    <div className="mt-9 grid gap-11">
      <Part n={1} title="Бүгін не шығады?"><ul className="grid gap-2.5 text-lg font-bold">{d.see.map((x) => <li key={x} className="flex gap-3"><Check className="mt-1 shrink-0 text-good" size={20} strokeWidth={3.6} />{x}</li>)}</ul></Part>
      <Part n={2} title="Эфир" ok={done === d.steps.length}>{done > 0 && <p className="mb-3 text-lg text-mute">{d.steps.length} қадамның {done}-і дайын.</p>}
        <ol className="mb-5 grid gap-1.5 text-lg">{d.steps.map((s, i) => <li key={s.title} className={`flex gap-3 ${steps[d.id]?.includes(i) ? 'text-mute line-through decoration-2' : 'font-bold'}`}><span className="w-5 shrink-0 tabular-nums">{i + 1}.</span>{s.title}</li>)}</ol>
        <Link to={`/live/${d.id}`} className="btn btn-lamp !min-h-14 !px-7 text-xl" data-testid="to-live"><Video />{done ? 'Эфирге оралу' : 'Эфирге кіру'}</Link></Part>
      <Part n={3} title="Үй тапсырмасы" ok={!!sent[d.id]}>{!ready ? <p className="flex items-center gap-3 rounded-[22px] bg-ice p-5 text-lg font-bold text-mute"><Lock className="shrink-0" />Эфир біткен соң ашылады.</p> : <>
        <h3 className="text-2xl">{d.home.title}</h3><p className="mt-1 text-lg">{d.home.text}</p><p className="mt-2 text-mute">Идея керек пе? {d.home.ideas.join(', ')}.</p>
        <Link to={labUrl(d, 'home')} className="btn btn-primary mt-4 !min-h-14 !px-7 text-xl" data-testid="to-home">Өз жобамды ашу<ArrowRight /></Link>
        <h4 className="mb-2 mt-7 text-xl font-extrabold">Дайын болса, белгіле</h4><ul className="grid gap-2">{d.home.must.map((x, i) => <li key={x}><button role="checkbox" aria-checked={ok.includes(i)} disabled={!!sent[d.id]} onClick={() => toggle('must', d.id, i)} className={`opt ${ok.includes(i) ? 'opt-good' : ''}`}><Box on={ok.includes(i)} />{x}</button></li>)}</ul>
        <p className="mt-3 text-lg"><b>Қиындау нұсқасы:</b> {d.home.extra}</p>
        {sent[d.id] ? <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[22px] bg-good-soft p-4 text-lg font-bold text-good">{dirty.includes(d.id) ? 'Жіберіліп жатыр. Интернет болмаса, қосылғанда өзі жіберіледі.' : 'Үй тапсырмаң мұғалімге жіберілді!'}<button className="btn btn-ghost !min-h-11" onClick={() => send(d.id, false)}>Қайта өзгерту</button></p> : <button className="btn btn-good mt-5" disabled={!all} onClick={() => void hand()} data-testid="send">Мұғалімге тапсыру</button>}{note && <p role="alert" className="mt-3 font-bold text-warn">{note}</p>}
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1"><span className="text-mute">Қосымша жаттығу:</span>{d.home.practice.map((p) => <Link key={p.to} to={p.to} className="flex min-h-11 items-center font-extrabold text-royal underline decoration-2 underline-offset-4">{p.title}</Link>)}</p></>}</Part>
    </div></>
}
export const Box = ({ on }: { on: boolean }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 ${on ? 'border-good bg-good text-white' : 'border-[#9fb4e6] bg-white'}`}>{on && <Check size={18} strokeWidth={4} />}</span>
