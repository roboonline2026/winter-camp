import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronRight } from 'lucide-react'
import { codeId, sync, today, useCamp } from '@/app/camp'
import { camp, type CampDay, labName, labUrl } from '@/content/camp'
import { db } from '@/app/db'
import { useApp } from '@/app/store'
import { Pic } from '@/components/ui'

export const totalStars = (s: { levels: Record<number, { stars: number }> }) => Object.values(s.levels).reduce((a, l) => a + l.stars, 0)

/** Оқушының басты беті: мұғалім ашқан күндер. Күнді басса, бірден сабақ ашылады */
export function Home() {
  const { open, ended, sent, steps } = useCamp(), name = useApp((s) => s.profile?.nickname), now = today(open), list = camp.filter((d) => open.includes(d.id)).sort((a, b) => b.id - a.id)
  if (!list.length) return <div className="page"><div className="grid justify-items-center gap-3 card px-6 py-14 text-center"><Pic id="snowman" className="w-40" /><h1 className="text-4xl">Сәлем, {name}!</h1><p className="max-w-md text-lg text-mute">Бүгінгі сабақ әлі ашылмады. Мұғалім ашқан кезде осы жерде пайда болады.</p></div></div>
  return <div className="page"><h1 className="mb-8 text-3xl sm:text-4xl">Сәлем, {name}!</h1><ul className="grid gap-6">{list.map((d) => { const big = d.id === now, go = steps[d.id]?.length ? 'Сабақты жалғастыру' : 'Сабаққа кіру'; return <li key={d.id} className="grid gap-3">
    <Link to={`/live/${d.id}`} className={`card flex items-center gap-4 overflow-hidden transition-colors sm:gap-5 hover:border-[#c3d1ee] ${big ? 'p-6 sm:!items-stretch sm:p-0' : 'p-4 sm:px-6'}`} data-testid={`day-${d.id}`}>{!big && <Pic id={d.pic} className="w-16 shrink-0 rounded-xl bg-[#cfe0fb] p-1.5 sm:w-20" />}<span className={`min-w-0 flex-1 ${big ? 'sm:self-center sm:py-11 sm:pl-10' : 'flex flex-wrap items-center gap-x-5 gap-y-2'}`}><span className={`block min-w-0 ${big ? '' : 'flex-[1_1_12rem]'}`}><span className="block text-mute">{big ? `Бүгін: ${d.id}-күн` : `${d.id}-күн`}</span><b className={`block font-head !font-semibold leading-tight ${big ? 'mt-3 text-3xl sm:text-[42px]' : 'text-xl'}`}>{d.title}</b><span className={`block text-mute ${big ? 'mt-3 text-lg sm:text-xl' : 'mt-1'}`}>{d.result}</span></span>
      <span className={`btn ${big ? 'btn-lamp mt-6 min-w-[212px] !justify-between text-lg' : 'btn-soft'}`}>{go}<ArrowRight size={20} /></span></span>{big && <Pic id={d.pic} className="hidden w-[36%] max-w-[380px] shrink-0 self-stretch bg-[#cfe0fb] p-7 sm:block" />}</Link>
    {ended.includes(d.id) && <Link to={`/task/${d.id}`} className="card flex min-h-[72px] items-center gap-4 px-5 text-lg font-semibold transition-colors hover:border-[#c3d1ee]" data-testid={`task-${d.id}`}><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${sent[d.id] ? 'bg-good-soft text-good' : 'bg-ice text-royal'}`}>{sent[d.id] ? <Check size={22} /> : <BookOpen size={22} strokeWidth={1.8} />}</span>{sent[d.id] ? 'Үй тапсырмасы тапсырылды' : 'Үй тапсырмасы'}<ChevronRight className="ml-auto shrink-0 text-mute" size={20} /></Link>}</li> })}</ul></div>
}
/** Үй тапсырмасы: мұғалім эфирден кейін ашады */
export function Task() {
  const d = camp.find((x) => x.id === +(useParams().n ?? 0)), ended = useCamp((s) => s.ended)
  return d && ended.includes(d.id) ? <TaskPage key={d.id} d={d} /> : <Navigate to="/home" replace />
}
function TaskPage({ d }: { d: CampDay }) {
  const [note, setNote] = useState(''), { must, sent, dirty, toggle, send, round } = useCamp(), ok = must[d.id] ?? [], all = ok.length === d.home.must.length
  const hand = async () => {
    if (d.lab === 'blocks' && !(await db.get(codeId(labName(d.id, 'home', round[d.id]))))) return setNote('Алдымен «Өз жобамды ашу» батырмасын басып, жобаңды жаса.')
    setNote(''); send(d.id, true); void sync()
  }
  return <div className="page !max-w-[820px]"><Link to="/home" className="mb-4 flex min-h-11 w-fit items-center gap-2 font-extrabold text-royal"><ArrowLeft size={20} />Басты бет</Link><p className="text-lg font-extrabold text-royal">{`${d.id}-күн. Үй тапсырмасы`}</p>
        <h1 className="text-4xl">{d.home.title}</h1><p className="mt-1 text-lg">{d.home.text}</p><p className="mt-2 text-mute">Идея керек пе? {d.home.ideas.join(', ')}.</p>
        <Link to={labUrl(d, 'home', round[d.id])} className="btn btn-primary mt-4 !min-h-14 !px-7 text-xl" data-testid="to-home">Өз жобамды ашу<ArrowRight /></Link>
        <h2 className="mb-2 mt-7 text-xl font-extrabold">Дайын болса, белгіле</h2><ul className="grid gap-2">{d.home.must.map((x, i) => <li key={x}><button role="checkbox" aria-checked={ok.includes(i)} disabled={!!sent[d.id]} onClick={() => toggle('must', d.id, i)} className={`opt ${ok.includes(i) ? 'opt-good' : ''}`}><Box on={ok.includes(i)} />{x}</button></li>)}</ul>
        <p className="mt-3 text-lg"><b>Қиындау нұсқасы:</b> {d.home.extra}</p>
        {sent[d.id] ? <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card bg-good-soft p-4 text-lg font-bold text-good">{dirty.includes(d.id) ? 'Жіберіліп жатыр. Интернет болмаса, қосылғанда өзі жіберіледі.' : 'Үй тапсырмаң мұғалімге жіберілді!'}<button className="btn btn-ghost !min-h-11" onClick={() => send(d.id, false)}>Қайта өзгерту</button></p> : <button className="btn btn-good mt-5" disabled={!all} onClick={() => void hand()} data-testid="send">Мұғалімге тапсыру</button>}{note && <p role="alert" className="mt-3 font-bold text-warn">{note}</p>}
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1"><span className="text-mute">Қосымша жаттығу:</span>{d.home.practice.map((p) => <Link key={p.to} to={p.to} className="flex min-h-11 items-center font-extrabold text-royal underline decoration-2 underline-offset-4">{p.title}</Link>)}</p></div>
}
export const Box = ({ on }: { on: boolean }) => <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 ${on ? 'border-good bg-good text-white' : 'border-[#9fb4e6] bg-white'}`}>{on && <Check size={18} strokeWidth={4} />}</span>
