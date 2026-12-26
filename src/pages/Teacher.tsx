import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { createClient, type Session } from '@supabase/supabase-js'
import { ArrowLeft, Check, ChevronDown, Copy, House, Lock, LockOpen, LogOut, Play, Trash2 } from 'lucide-react'
import { today } from '@/app/camp'
import { CLOUD_KEY, CLOUD_URL, showCode } from '@/app/cloud'
import { camp, type CampDay, campDay, timeline } from '@/content/camp'
import { Confirm, Loading } from '@/components/ui'
import { safeUrl } from './Camp'

const sb = createClient(CLOUD_URL, CLOUD_KEY)
interface DayRow { id: number; is_open: boolean; home_open: boolean }
interface Pupil { id: string; name: string; code: string; last_seen: string | null; marks: { day: number; steps: number[]; must: number[]; sent_at: string | null }[]; projects: { id: string; name: string; saved_at: number }[] }
interface Data { days: DayRow[]; liveUrl: string; pupils: Pupil[] }

/** Мұғалім беті: пошта мен құпиясөз арқылы ашылады, рұқсатты дерекқор тексереді */
export default function Teacher() {
  const { student, id } = useParams(), [ses, setSes] = useState<Session | null | undefined>(undefined), [ok, setOk] = useState<boolean | null>(null), uid = ses?.user.id
  useEffect(() => { void sb.auth.getSession().then((r) => setSes(r.data.session)); const { data } = sb.auth.onAuthStateChange((_, s) => setSes(s)); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => { setOk(null); if (uid) void sb.from('teachers').select('user_id').then((r) => setOk(r.error ? null : r.data.length > 0)) }, [uid])
  if (ses === undefined) return <Loading />
  if (!ses) return <Login />
  if (ok === null) return <Loading text="Рұқсат тексеріліп жатыр…" />
  if (!ok) return <div className="page !max-w-xl"><h1 className="text-3xl">Бұл аккаунт мұғалім тізімінде жоқ</h1><button className="btn btn-soft mt-5" onClick={() => void sb.auth.signOut()}>Басқа аккаунтпен кіру</button></div>
  return student && id ? <Work student={student} id={id} /> : <Board />
}
function Login() {
  const [err, setErr] = useState(''), [wait, setWait] = useState(false)
  const go = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setWait(true); setErr('')
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) }).catch(() => ({ error: { status: 0 } }))
    setWait(false); if (error) setErr(error.status === 400 ? 'Пошта немесе құпиясөз қате.' : 'Кіру мүмкін болмады. Интернетті тексеріп, қайта көр.')
  }
  return <main className="grid min-h-dvh place-items-center bg-ice p-5"><form onSubmit={(e) => void go(e)} className="w-full max-w-md rounded-[28px] bg-white p-7"><img src="/brand/logo.png" alt="genius_lab" className="h-10" /><h1 className="mt-5 text-3xl">Мұғалімнің кіруі</h1>
    <label className="mt-5 block font-bold">Пошта<input className="field mt-1" name="email" type="email" autoComplete="username" required /></label><label className="mt-3 block font-bold">Құпиясөз<input className="field mt-1" name="password" type="password" autoComplete="current-password" required /></label>
    {err && <p role="alert" className="mt-3 font-bold text-warn">{err}</p>}<button className="btn btn-primary mt-5 w-full" disabled={wait}>Кіру</button></form></main>
}
function Board() {
  const [data, setData] = useState<Data | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState<'days' | 'kids'>('days')
  const load = useCallback(async () => {
    const [d, c, s] = await Promise.all([sb.from('days').select('*').order('id'), sb.from('camp').select('live_url').single(), sb.from('students').select('id,name,code,last_seen,marks(day,steps,must,sent_at),projects(id,name,saved_at)').order('name')])
    if (d.error || c.error || s.error) return setErr('Дерек жаңармады. Интернетті тексер.')
    setErr(''); setData({ days: d.data, liveUrl: c.data.live_url, pupils: s.data as Pupil[] })
  }, [])
  useEffect(() => { void load(); const t = setInterval(() => document.visibilityState === 'visible' && void load(), 15000); return () => clearInterval(t) }, [load])
  const act = async (r: PromiseLike<{ error: unknown }>) => { const { error } = await r; await load(); if (error) setErr('Өзгеріс сақталмады. Қайта көр.'); return !error }
  if (!data) return err ? <div className="page"><p role="alert" className="font-bold text-warn">{err}</p><button className="btn btn-soft mt-4" onClick={() => void load()}>Қайта көру</button></div> : <Loading />
  return <div className="page !max-w-[1040px]"><header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3"><img src="/brand/logo.png" alt="genius_lab" className="h-10" /><h1 className="flex-1 text-4xl">Мұғалім беті</h1><button className="btn btn-soft !min-h-11" onClick={() => void sb.auth.signOut()}><LogOut size={18} />Шығу</button></header>
    {err && <p role="alert" className="mb-4 rounded-2xl bg-warn-soft p-4 font-bold text-warn">{err}</p>}
    <div className="mb-6 flex gap-2" role="tablist">{([['days', 'Күндер'], ['kids', `Оқушылар (${data.pupils.length})`]] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-12 rounded-2xl px-5 text-lg font-extrabold ${tab === k ? 'bg-navy text-white' : 'bg-ice'}`}>{t}</button>)}</div>
    {tab === 'days' ? <Days data={data} act={act} /> : <Kids data={data} act={act} />}</div>
}
type Act = (r: PromiseLike<{ error: unknown }>) => Promise<boolean>
function Days({ data, act }: { data: Data; act: Act }) {
  const n = today(data.days.filter((d) => d.is_open).map((d) => d.id)), [show, setShow] = useState(n || 1), [url, setUrl] = useState(data.liveUrl), bad = !!url && !safeUrl(url), [saved, setSaved] = useState(false)
  return <><form className="mb-8 max-w-xl" onSubmit={(e) => { e.preventDefault(); if (!bad) void act(sb.from('camp').update({ live_url: url }).eq('id', 1)).then(setSaved) }}><label className="block text-lg font-extrabold">Google Meet сілтемесі<input className="field mt-1" type="url" value={url} placeholder="https://meet.google.com/…" onChange={(e) => { setUrl(e.target.value.trim()); setSaved(false) }} aria-invalid={bad} /></label>{bad && <p className="mt-1 text-warn">Сілтеме https:// деп басталуы керек.</p>}
      <div className="mt-2 flex items-center gap-3"><button className="btn btn-primary !min-h-11" disabled={bad || url === data.liveUrl}>Сақтау</button><span role="status" className="font-bold text-good">{saved && url === data.liveUrl ? 'Сақталды, балаларға көрінеді' : ''}</span></div></form>
    <ol className="grid gap-3">{camp.map((d) => <Row key={d.id} d={d} row={data.days.find((x) => x.id === d.id)!} now={d.id === n} show={show === d.id} onShow={() => setShow(show === d.id ? 0 : d.id)} act={act} />)}</ol></>
}
function Row({ d, row, now, show, onShow, act }: { d: CampDay; row: DayRow; now: boolean; show: boolean; onShow: () => void; act: Act }) {
  const on = row.is_open, end = on && row.home_open, set = (p: Partial<DayRow>) => void act(sb.from('days').update(p).eq('id', d.id))
  return <li className={`rounded-[24px] border-[3px] bg-ice ${now ? 'border-lamp' : 'border-transparent'}`}><div className="flex flex-wrap items-center gap-3 p-4 sm:px-5"><button onClick={onShow} aria-expanded={show} className="flex min-h-12 min-w-[240px] flex-1 items-center gap-3 text-left"><ChevronDown className={`shrink-0 text-royal transition-transform ${show ? '' : '-rotate-90'}`} /><span><b className="block text-xl leading-tight">{d.id}-күн. {d.title}</b><span className="text-mute">{on ? (now ? 'Бүгінгі күн, оқушыға ашық' : 'Оқушыға ашық') : 'Жабық'}{end && ', үй тапсырмасы берілді'}</span></span></button>
      <button className={`btn !min-h-11 ${on ? 'btn-soft !bg-white' : 'btn-primary'}`} data-testid={`open-${d.id}`} onClick={() => set({ is_open: !on })}>{on ? <><Lock size={18} />Жабу</> : <><LockOpen size={18} />Ашу</>}</button>
      {on && <button className={`btn !min-h-11 ${end ? 'btn-soft !bg-white' : 'btn-good'}`} data-testid={`end-${d.id}`} onClick={() => set({ home_open: !end })}>{end ? <Check size={18} /> : <House size={18} />}{end ? 'Үй тапсырмасын жабу' : 'Үй тапсырмасын ашу'}</button>}</div>
    {show && <div className="grid gap-7 rounded-b-[21px] bg-white p-5 sm:p-6"><p className="text-lg"><b>Соңғы нәтиже:</b> {d.result}. <b>Үйренеді:</b> {d.learn.join(', ').toLowerCase().replace('arduino uno', 'Arduino UNO')}.</p>
      <section><h3 className="mb-2 text-xl">Эфир жоспары</h3><ol className="divide-y-2 divide-line">{timeline(d).map((t) => <li key={t.title} className="grid gap-x-4 py-3 sm:grid-cols-[84px_minmax(0,1fr)]"><b className="tabular-nums text-royal">{t.from}–{t.to} мин</b><div><b>{t.title}</b>{t.step && <><p><span className="font-bold text-mute">Көрсету:</span> {t.step.show}</p><p><span className="font-bold text-mute">Түсіндіру:</span> {t.step.why}</p></>}{!t.step && t.from === 0 && <p>{d.see.join('. ')}.</p>}</div></li>)}</ol></section>
      <section><h3 className="mb-2 text-xl">Үй тапсырмасы: {d.home.title}</h3><p>{d.home.text} Идеялар: {d.home.ideas.join(', ').toLowerCase()}.</p><ul className="mt-2 list-disc pl-5">{d.home.must.map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-2"><b>Үлкендерге қосымша:</b> {d.home.extra}</p></section></div>}</li>
}
const online = (t: string | null) => !!t && Date.now() - Date.parse(t) < 90000
function Kids({ data, act }: { data: Data; act: Act }) {
  const nav = useNavigate(), [n, setN] = useState(today(data.days.filter((d) => d.is_open).map((d) => d.id)) || 1), d = campDay(n)!, [names, setNames] = useState(''), [del, setDel] = useState<Pupil | null>(null), [copied, setCopied] = useState('')
  const list = names.split('\n').map((x) => x.trim().slice(0, 24)).filter(Boolean), sent = data.pupils.filter((p) => p.marks.some((m) => m.day === n && m.sent_at)).length
  const copy = (p: Pupil) => void navigator.clipboard.writeText(`${location.origin}/age#${p.code}`).then(() => setCopied(p.id), () => setCopied(''))
  const remove = async (p: Pupil) => {
    if (p.projects.length) { const { error } = await sb.storage.from('projects').remove(p.projects.map((f) => `${p.id}/${f.id}.sb3`)); if (error) return act(Promise.resolve({ error })) }
    return act(sb.from('students').delete().eq('id', p.id))
  }
  return <><div className="mb-3 flex flex-wrap items-center gap-2">{camp.map((x) => <button key={x.id} aria-pressed={x.id === n} onClick={() => setN(x.id)} className={`min-h-11 rounded-2xl px-4 font-extrabold ${x.id === n ? 'bg-royal text-white' : 'bg-ice'}`}>{x.id}-күн</button>)}<b className="ml-auto">{n}-күн тапсырмасын {sent} бала тапсырды</b></div>
    <ul className="grid gap-2">{data.pupils.map((p) => { const m = p.marks.find((x) => x.day === n), k = m?.steps.length ?? 0, next = d.steps.findIndex((_, i) => !m?.steps.includes(i)), has = (x: string) => p.projects.some((f) => f.id === x)
      return <li key={p.id} data-pupil={p.name} className="grid items-center gap-x-4 gap-y-2 rounded-[22px] bg-ice p-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_180px_120px_400px]"><span className="min-w-0"><b className="block text-lg leading-tight">{p.name}</b><span className={`text-sm font-bold ${online(p.last_seen) ? 'text-good' : 'text-mute'}`}>{online(p.last_seen) ? 'Қазір сайтта' : p.last_seen ? `Соңғы рет: ${new Date(p.last_seen).toLocaleString('ru', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Әлі кірмеген'}</span></span>
        <span className=""><b className="block tabular-nums">Эфир: {k} / {d.steps.length} қадам</b><span className="text-sm text-mute">{k ? (next < 0 ? 'Бәрі дайын' : `Қазір: ${d.steps[next].title}`) : 'Бастамаған'}</span></span><span className={`font-bold ${m?.sent_at ? 'text-good' : 'text-mute'}`}>{m?.sent_at ? 'Үй жұмысы тапсырылды' : `Үй жұмысы: ${m?.must.length ?? 0} / ${d.home.must.length}`}</span>
        <span className="flex flex-wrap gap-1 lg:justify-end">{([[`s-camp-${n}`, 'Эфир'], [`s-home-${n}`, 'Үй']] as const).filter(([x]) => has(x)).map(([x, t]) => <button key={x} className="btn btn-soft !min-h-11 !bg-white !px-3" onClick={() => nav(`/teacher/${p.id}/${x}`)} title="Жобасын ашып көру"><Play size={17} />{t}</button>)}
          <button className="btn btn-soft !min-h-11 !bg-white !px-3 tabular-nums" onClick={() => copy(p)} title="Кіру сілтемесін көшіру">{copied === p.id ? <Check size={17} /> : <Copy size={17} />}{showCode(p.code)}</button><button className="icon-btn !text-[#c93a30]" onClick={() => setDel(p)} aria-label={`${p.name} дегенді өшіру`}><Trash2 size={18} /></button></span></li> })}</ul>
    <p className="mt-3 text-mute">Кодты бассаң, баланың кіру сілтемесі көшіріледі. Әр сілтемені тек сол баланың өзіне жібер.</p>
    <form className="mt-7 max-w-xl rounded-[24px] bg-ice p-5" onSubmit={(e) => { e.preventDefault(); if (list.length) void act(sb.from('students').insert(list.map((name) => ({ name })))).then((ok) => ok && setNames('')) }}><label className="block text-lg font-extrabold">Бала қосу<textarea className="field mt-1 min-h-28" value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Айша\nНұрлан Б.'} /></label><p className="mt-1 text-mute">Әр жолға бір бала. Толық аты-жөнін жазбаған дұрыс, аты жеткілікті.</p><button className="btn btn-primary mt-3" disabled={!list.length}>{list.length > 1 ? `${list.length} баланы қосу` : 'Қосу'}</button></form>
    <Confirm open={!!del} onClose={() => setDel(null)} title={`${del?.name} дегенді өшіреміз бе?`} text="Коды, белгілері және сервердегі барлық жобасы біржола өшеді." yes="Иә, өшіру" onYes={() => { if (del) void remove(del) }} /></>
}
/** Баланың жобасын көру. Мұнда өзгерткені балаға сақталмайды */
function Work({ student, id }: { student: string; id: string }) {
  const nav = useNavigate(), frame = useRef<HTMLIFrameElement>(null), [state, setState] = useState<'load' | 'ok' | 'bad'>('load'), [title, setTitle] = useState('')
  useEffect(() => { void sb.from('projects').select('name, students(name)').eq('student_id', student).eq('id', id).maybeSingle().then(({ data }) => { if (data) setTitle(`${(data.students as unknown as { name: string }).name}: ${data.name}`) }) }, [student, id])
  const start = async () => {
    const lab = frame.current?.contentWindow?.lab, { data } = await sb.storage.from('projects').download(`${student}/${id}.sb3`)
    try { if (!lab || !data) throw new Error('file'); await lab.open(data, () => {}); setState('ok') } catch (e) { console.error(e); setState('bad') }
  }
  return <div className="flex h-dvh flex-col bg-ice"><header className="flex items-center gap-3 bg-white px-3 py-2"><button className="icon-btn" onClick={() => nav('/teacher')} aria-label="Оралу"><ArrowLeft /></button><h1 className="min-w-0 flex-1 truncate text-xl">{title}</h1><span className="text-sm font-bold text-mute">Тек көру: өзгерісің сақталмайды</span></header>
    <div className="relative min-h-0 flex-1"><iframe ref={frame} src="/scratch-editor/index.html" title="Баланың жобасы" className="h-full w-full" onLoad={() => void start()} />{state !== 'ok' && <div className="absolute inset-0 grid place-items-center bg-ice">{state === 'load' ? <Loading text="Жоба ашылып жатыр…" /> : <b className="text-xl">Жоба ашылмады.</b>}</div>}</div></div>
}
