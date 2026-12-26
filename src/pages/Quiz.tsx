import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight, Check, Minus, Plus, X } from 'lucide-react'
import { useApp } from '@/app/store'
import { type Question, quizzes } from '@/content/quiz'
import { Bar, Celebrate, Pic, Spark } from '@/components/ui'
import { MiniBoard } from '@/engine/program/Board'
import { blockInfo } from '@/engine/program/Workspace'
import { flatten, parse } from '@/engine/program/blocks'
import { run } from '@/engine/program/run'
import { buildWorld } from '@/engine/program/world'
import { OrderList, Pairs, shuffle } from '@/engine/lesson/activities'
import { BlockView } from '@/engine/game/BlockView'
import { Axes, Look, Stage } from '@/engine/game/Stage'
import { game } from '@/content/build'
import { quizOf } from '@/content/progress'
import { sfx } from '@/engine/sfx'

export default function Quiz() {
  const n = +(useParams().n ?? 1)
  return quizzes[n] ? <DayQuiz key={n} day={n} /> : <Navigate to="/map" replace />
}
function DayQuiz({ day }: { day: number }) {
  const quiz = quizzes[day], nav = useNavigate(), app = useApp(), { finishQuiz, completeActivity } = app, saved = quizOf(app, day)
  const [set, setSet] = useState<Question[] | null>(null), [i, setI] = useState(0), [wrong, setWrong] = useState<string[]>([]), [ans, setAns] = useState<boolean | null>(null), [end, setEnd] = useState(false)
  const begin = (qs: Question[]) => { setSet(qs); setI(0); setWrong([]); setAns(null); setEnd(false) }
  if (!set) return <div className="grid min-h-dvh place-items-center bg-ice p-5"><div className="w-full max-w-lg rounded-[28px] bg-white p-8 text-center"><Spark className="mx-auto w-28" /><h1 className="mt-3 text-4xl">Соңғы тапсырма</h1><p className="mt-3 text-lg text-mute">{quiz.length} сұрақ бар. Уақыт шектелмеген. Қателессең де, әр жауаптың түсіндірмесін көресің.</p>{saved && <p className="mt-3 font-extrabold">Ең жақсы нәтижең: {saved.best} / {saved.total}</p>}
    <div className="mt-6 grid gap-3"><button className="btn btn-primary text-lg" onClick={() => begin(quiz)}>{saved ? 'Қайта өту' : 'Бастау'}<ArrowRight size={20} /></button>{!!saved?.wrong.length && <button className="btn btn-lamp" onClick={() => begin(quiz.filter((q) => saved.wrong.includes(q.id)))}>Тек қате кеткендерді шешу ({saved.wrong.length})</button>}<button className="btn btn-ghost" onClick={() => nav(`/day/${day}`)}>Күн жоспарына оралу</button></div></div></div>
  const finish = () => { const score = quiz.length - wrong.length; finishQuiz({ score, total: quiz.length, wrong }, day); completeActivity(day === 1 ? 'final' : `final${day}`, { xp: 40, crystals: 5 }); setEnd(true); sfx('win') }
  if (end) { const ok = quiz.length - wrong.length; return <div className="min-h-dvh bg-ice p-5">{!wrong.length && <Celebrate />}<div className="mx-auto max-w-2xl"><div className="rounded-[28px] bg-navy p-8 text-center text-white"><Spark className="mx-auto w-24" mood="happy" /><h1 className="mt-2 text-5xl tabular-nums">{ok} / {quiz.length}</h1><p className="mt-2 text-lg font-bold text-[#d3defb]">{wrong.length ? 'Жақсы нәтиже! Мына сұрақтарды тағы бір қарап шық.' : 'Бір де қате жоқ. Керемет!'}</p></div>
    <div className="mt-4 grid gap-3">{quiz.filter((q) => wrong.includes(q.id)).map((q) => <div key={q.id} className="rounded-[22px] bg-white p-5"><b className="text-sm text-royal">{q.topic}</b><h2 className="text-xl">{q.q}</h2><p className="mt-2 text-mute">{q.why}</p></div>)}</div>
    <div className="mt-5 flex flex-wrap gap-3">{wrong.length > 0 && <button className="btn btn-lamp" onClick={() => begin(quiz.filter((q) => wrong.includes(q.id)))}>Қатемен жұмыс</button>}<button className="btn btn-primary" onClick={() => nav(`/results/${day}`)}>Күн нәтижесін көру<ArrowRight size={20} /></button></div></div></div> }
  const q = set[i]
  const answer = (ok: boolean) => { if (ans !== null) return; setAns(ok); if (!ok) setWrong([...wrong, q.id]); sfx(ok ? 'good' : 'retry') }
  return <div className="flex min-h-dvh flex-col bg-ice"><header className="flex items-center gap-4 bg-white px-4 py-3"><button className="icon-btn" onClick={() => setSet(null)} aria-label="Тесттен шығу"><X /></button><div className="flex-1"><Bar value={(i + (ans !== null ? 1 : 0)) / set.length} label="Тест барысы" /></div><b className="tabular-nums">{i + 1} / {set.length}</b></header>
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-7"><b className="text-royal">{q.topic}</b><h1 className="mb-6 mt-1 text-2xl sm:text-3xl">{q.q}</h1><Ask key={q.id + set.length} q={q} done={ans !== null} onAnswer={answer} /></main>
    {ans !== null && <div role="status" className={`sticky bottom-0 px-4 py-4 ${ans ? 'bg-good-soft' : 'bg-warn-soft'}`}><div className="mx-auto flex max-w-3xl flex-wrap items-center gap-4"><p className="min-w-60 flex-1"><b className={`block text-xl ${ans ? 'text-good' : 'text-warn'}`}>{ans ? 'Дұрыс!' : 'Дұрыс жауап басқа'}</b>{q.why}</p><button className="btn btn-primary" data-testid="quiz-next" onClick={() => { if (i === set.length - 1) finish(); else { setI(i + 1); setAns(null) } }}>{i === set.length - 1 ? 'Нәтижені көру' : 'Келесі сұрақ'}<ArrowRight size={20} /></button></div></div>}</div>
}
function Ask({ q, done, onAnswer }: { q: Question; done: boolean; onAnswer: (ok: boolean) => void }) {
  const [pick, setPick] = useState(-1), [hit, setHit] = useState(''), [tap, setTap] = useState<[number, number] | null>(null), [n, setN] = useState(1), miss = useState({ v: 0 })[0]
  const world = useMemo(() => ('map' in q ? buildWorld(q) : null), [q]), prog = useMemo(() => ('program' in q ? parse(q.program) : []), [q])
  const right = useMemo(() => (q.kind === 'match' ? shuffle(q.pairs, 4) : []), [q]), base = useMemo(() => (q.kind === 'order' ? q.items.map((text, i) => ({ id: `${i}`, text })) : []), [q]), [cards, setCards] = useState(() => shuffle(base, 9))
  const opt = (k: number, good: boolean, children: React.ReactNode) => <button key={k} disabled={done} onClick={() => { setPick(k); onAnswer(good) }} className={`opt ${done && good ? 'opt-good' : done && pick === k ? 'opt-bad' : ''}`}>{children}{done && good && <Check className="ml-auto text-good" />}</button>
  switch (q.kind) {
    case 'choice': return <div className={q.pic ? 'grid items-center gap-6 sm:grid-cols-[180px_minmax(0,1fr)]' : ''}>{q.pic && <Pic id={q.pic} className="mx-auto w-40 rounded-[24px] bg-[#cfe0fb] p-2" />}{q.script && <div className="mb-5"><BlockView scripts={q.script} sprites={q.names ?? []} /></div>}<div className="grid gap-3">{q.options.map((o, k) => opt(k, k === q.correct, o))}</div></div>
    case 'match': return <><Pairs pairs={q.pairs} right={right} onMiss={() => { miss.v++ }} onDone={() => onAnswer(miss.v <= 1)} /><p className="mt-4 text-center text-sm font-bold text-mute">Бір рет қателессең де, жауабың дұрыс саналады.</p></>
    case 'order': return <div className="mx-auto max-w-lg"><OrderList cards={cards} setCards={setCards} locked={done} /><button className="btn btn-primary mt-5 w-full" disabled={done} onClick={() => onAnswer(cards.every((c, k) => c.id === `${k}`))}>Жауап беру</button></div>
    case 'predict': return <div className="grid items-center gap-6 sm:grid-cols-2"><MiniBoard world={world!} frames={done ? run(world!, prog).frames : []} labels={q.options} /><div><Program blocks={prog} /><div className="mt-4 grid grid-cols-2 gap-3">{q.options.map((o, k) => opt(k, k === q.correct, <b className="w-full text-center text-2xl">{o.label}</b>))}</div></div></div>
    case 'bug': return <div className="grid items-center gap-6 sm:grid-cols-2"><MiniBoard world={world!} frames={run(world!, prog).frames} /><Program blocks={prog} pick={done ? undefined : (k) => { setPick(k); onAnswer(k === q.bug) }} good={done ? q.bug : undefined} bad={done && pick !== q.bug ? pick : undefined} /></div>
    case 'line': return <><BlockView scripts={q.script} sprites={q.names} onPick={done ? undefined : (id) => { setHit(id); onAnswer(id === q.bug) }} good={done ? q.bug : undefined} bad={done && hit !== q.bug ? hit : undefined} />{!done && <p className="mt-4 font-bold text-mute">Қате деп ойлаған блокты бас.</p>}</>
    case 'point': return <div className="mx-auto aspect-[4/3] w-full max-w-[min(100%,calc((100dvh-330px)*1.33))] cursor-crosshair touch-none overflow-hidden rounded-[22px]" data-point onPointerDown={(e) => { if (done) return; const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 480 - 240, y = 180 - ((e.clientY - r.top) / r.height) * 360; setTap([x, y]); onAnswer(Math.hypot(x - q.x, y - q.y) <= 24) }}><Stage doc={game(q.bg, [])} assets={{ hero: null }} label="Координаталар сахнасы"><Axes />{done && <g transform={`translate(${q.x} ${-q.y}) scale(.35)`}><Look s={{ look: 'crystal' }} assets={{ hero: null }} /></g>}{tap && <path d={`M${tap[0] - 7} ${-tap[1] - 7}l14 14m0-14l-14 14`} stroke="#C93A30" strokeWidth="4" strokeLinecap="round" />}</Stage></div>
    case 'count': return <div><Code lines={q.code} /><div className="flex flex-wrap items-center gap-3"><button className="btn btn-soft" disabled={done || n <= 0} onClick={() => setN(n - 1)} aria-label="Азайту"><Minus /></button><b className="w-16 text-center text-5xl tabular-nums" aria-live="polite">{n}</b><button className="btn btn-soft" disabled={done || n >= q.max} onClick={() => setN(n + 1)} aria-label="Көбейту"><Plus /></button><button className="btn btn-primary" disabled={done} onClick={() => onAnswer(n === q.answer)}>Жауап беру</button></div></div>
  }
}
function Program({ blocks, pick, good, bad }: { blocks: ReturnType<typeof parse>; pick?: (k: number) => void; good?: number; bad?: number }) {
  return <ol className="grid justify-items-start gap-1.5">{flatten(blocks).map((b, k) => { const f = blockInfo[b.type]; return <li key={b.id}><button disabled={!pick} onClick={() => pick?.(k)} className={`flex min-h-11 items-center gap-2 rounded-2xl px-4 font-extrabold text-white ${good === k ? 'ring-4 ring-good ring-offset-2' : bad === k ? 'ring-4 ring-[#e08a4f] ring-offset-2' : ''}`} style={{ background: f.color }}><f.icon size={20} />{f.name}</button></li> })}</ol>
}
const Code = ({ lines }: { lines: string[] }) => <pre className="mb-5 w-fit rounded-[20px] bg-navy px-6 py-4 font-sans text-lg font-bold leading-loose text-white">{lines.join('\n')}</pre>
