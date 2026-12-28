import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { ArrowLeft, Check, ChevronDown, Copy, House, Link as LinkIcon, Lock, LockOpen, LogOut, Pencil, Play, Plus, Presentation, RotateCcw, Trash2 } from 'lucide-react'
import { today } from '@/app/camp'
import { showCode } from '@/app/cloud'
import { sb } from '@/app/teacher'
import { camp, type CampDay, campDay, labName } from '@/content/camp'
import { AirLink } from '@/components/AirLink'
import { LangSwitch } from '@/i18n/LangSwitch'
import { fresh } from '@/app/build'
import { ThemeSwitch } from '@/components/ThemeSwitch'
import { Confirm, Loading, Modal } from '@/components/ui'
import { scriptOf } from '@/content/script'
import { Lesson } from './Lesson'

interface DayRow { day: number; is_open: boolean; home_open: boolean }
interface Group { id: string; name: string; group_days: DayRow[] }
interface Pupil { id: string; name: string; group_id: string; code: string; last_seen: string | null; marks: { day: number; steps: number[]; must: number[]; sent_at: string | null; round: number }[]; projects: { id: string; name: string; saved_at: number }[] }
interface Data { groups: Group[]; pupils: Pupil[] }
const openDays = (g: Group) => g.group_days.filter((d) => d.is_open).map((d) => d.day)

/** Мұғалім беті: пошта мен құпиясөз арқылы ашылады, рұқсатты дерекқор тексереді */
export default function Teacher() {
  const { student, id, day } = useParams(), group = useSearchParams()[0].get('g') ?? '', [ses, setSes] = useState<Session | null | undefined>(undefined), [ok, setOk] = useState<boolean | null>(null), uid = ses?.user.id
  useEffect(() => { void sb.auth.getSession().then((r) => setSes(r.data.session)); const { data } = sb.auth.onAuthStateChange((_, s) => setSes(s)); return () => data.subscription.unsubscribe() }, [])
  useEffect(() => { setOk(null); if (uid) void sb.from('teachers').select('user_id').then((r) => setOk(r.error ? null : r.data.length > 0)) }, [uid])
  if (ses === undefined) return <Loading />
  if (!ses) return <Login />
  if (ok === null) return <Loading text="Рұқсат тексеріліп жатыр…" />
  if (!ok) return <div className="page !max-w-xl"><h1 className="text-3xl">Бұл аккаунт мұғалім тізімінде жоқ</h1><button className="btn btn-soft mt-5" onClick={() => void sb.auth.signOut()}>Басқа аккаунтпен кіру</button></div>
  if (day) return <Teach key={day} n={+day} group={group} />
  return student && id ? <Work student={student} id={id} group={group} /> : <Board />
}
function Login() {
  const [err, setErr] = useState(''), [wait, setWait] = useState(false)
  const go = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); setWait(true); setErr('')
    const { error } = await sb.auth.signInWithPassword({ email: String(f.get('email')).trim(), password: String(f.get('password')) }).catch(() => ({ error: { status: 0 } }))
    setWait(false); if (error) setErr(error.status === 400 ? 'Пошта немесе құпиясөз қате.' : 'Кіру мүмкін болмады. Интернетті тексеріп, қайта көр.')
  }
  return <main className="grid min-h-dvh place-items-center bg-page p-5"><form onSubmit={(e) => void go(e)} className="card w-full max-w-md p-7 sm:p-9"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="genius_lab" className="h-10" /><LangSwitch className="mt-4" /><h1 className="mt-4 text-3xl">Мұғалімнің кіруі</h1>
    <label className="mt-5 block font-bold">Пошта<input className="field mt-1" name="email" type="email" autoComplete="username" required /></label><label className="mt-3 block font-bold">Құпиясөз<input className="field mt-1" name="password" type="password" autoComplete="current-password" required /></label>
    {err && <p role="alert" className="mt-3 font-bold text-warn">{err}</p>}<button className="btn btn-primary mt-5 w-full" disabled={wait}>Кіру</button></form></main>
}
function Board() {
  const [data, setData] = useState<Data | null>(null), [err, setErr] = useState(''), [tab, setTab] = useState<'days' | 'kids'>('days'), [q, setQ] = useSearchParams(), [ask, setAsk] = useState<'' | 'name' | 'drop'>('')
  const load = useCallback(async () => {
    const [d, s] = await Promise.all([sb.from('groups').select('id,name,group_days(day,is_open,home_open)').order('created_at'), sb.from('students').select('id,name,code,group_id,last_seen,marks(day,steps,must,sent_at,round),projects(id,name,saved_at)').order('name')])
    if (d.error || s.error) return setErr('Дерек жаңармады. Интернетті тексер.')
    setErr(''); setData({ groups: d.data, pupils: s.data as Pupil[] })
  }, [])
  useEffect(() => { void load(); const t = setInterval(() => document.visibilityState === 'visible' && void load(), 15000); return () => clearInterval(t) }, [load])
  const act = async (r: PromiseLike<{ error: unknown }>) => { const { error } = await r; await load(); if (error) setErr('Өзгеріс сақталмады. Қайта көр.'); return !error }
  if (!data) return err ? <div className="page"><p role="alert" className="font-bold text-warn">{err}</p><button className="btn btn-soft mt-4" onClick={() => void load()}>Қайта көру</button></div> : <Loading />
  const g = data.groups.find((x) => x.id === q.get('g')) ?? data.groups[0], mine = data.pupils.filter((p) => p.group_id === g?.id), pick = (id: string) => { setAsk(''); setQ({ g: id }, { replace: true }) }
  const add = async () => {
    const used = data.groups.map((x) => x.name); let n = data.groups.length + 1
    while (used.includes(`${n}-топ`)) n++
    let id = ''
    if (await act(sb.from('groups').insert({ name: `${n}-топ` }).select('id').single().then((r) => { id = r.data?.id ?? ''; return r }))) { pick(id); setTab('kids') }
  }
  return <div className="page !max-w-[1200px]"><header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="genius_lab" className="h-10" /><h1 className="flex-1 text-4xl">Мұғалім беті</h1><span className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></span><button className="btn btn-soft !min-h-11" onClick={() => void sb.auth.signOut()}><LogOut size={18} />Шығу</button></header>
    {err && <p role="alert" className="mb-4 rounded-2xl bg-warn-soft p-4 font-bold text-warn">{err}</p>}
    <section aria-label="Топтар" className="mb-6 flex flex-wrap items-center gap-2">{data.groups.map((x) => <button key={x.id} aria-pressed={x.id === g?.id} onClick={() => pick(x.id)} data-testid="group" className={`min-h-12 rounded-xl border px-4 font-semibold ${x.id === g?.id ? 'border-royal bg-ice text-royal' : 'border-line bg-white hover:border-[#c3d1ee]'}`}>{x.name} <span className="font-bold text-mute">{data.pupils.filter((p) => p.group_id === x.id).length}</span></button>)}
      <button className="btn btn-soft !min-h-12" onClick={() => void add()} data-testid="add-group"><Plus size={19} />Топ қосу</button></section>
    {g && <><div className="mb-4 flex flex-wrap items-center gap-2">{ask === 'name' ? <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get('name')).trim(); if (name) void act(sb.from('groups').update({ name }).eq('id', g.id)).then((ok) => ok && setAsk('')) }}><input className="field !w-64" name="name" defaultValue={g.name} maxLength={30} aria-label="Топтың аты" autoFocus required /><button className="btn btn-primary !min-h-11">Сақтау</button><button type="button" className="btn btn-soft !min-h-11" onClick={() => setAsk('')}>Болдырмау</button></form>
      : <><h2 className="text-3xl">{g.name}</h2><button className="icon-btn" onClick={() => setAsk('name')} aria-label="Топтың атын өзгерту"><Pencil size={18} /></button>{data.groups.length > 1 && <button className="icon-btn danger-ink" onClick={() => setAsk('drop')} aria-label="Топты өшіру"><Trash2 size={18} /></button>}</>}</div>
    <div className="tabs mb-6" role="tablist">{([['days', 'Күндер'], ['kids', `Оқушылар (${mine.length})`]] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className="tab">{t}</button>)}</div>
    {tab === 'days' ? <Days key={g.id} g={g} act={act} /> : <Kids key={g.id} g={g} groups={data.groups} pupils={mine} act={act} />}
    <Confirm open={ask === 'drop'} onClose={() => setAsk('')} title={mine.length ? 'Бұл топта балалар бар' : `«${g.name}» тобын өшіреміз бе?`} text={mine.length ? 'Алдымен балаларды басқа топқа ауыстыр, сосын топты өшіруге болады.' : 'Топтың ашық күндері мен Zoom сілтемесі де өшеді.'} yes={mine.length ? 'Түсінікті' : 'Иә, өшіру'} onYes={() => { setAsk(''); if (!mine.length) void act(sb.from('groups').delete().eq('id', g.id)) }} /></>}</div>
}
type Act = (r: PromiseLike<{ error: unknown }>) => Promise<boolean>
function Days({ g, act }: { g: Group; act: Act }) {
  const n = today(openDays(g)), [show, setShow] = useState(n || 1)
  return <ol className="grid gap-3">{camp.map((d) => <Row key={d.id} d={d} group={g.id} row={g.group_days.find((x) => x.day === d.id)!} now={d.id === n} show={show === d.id} onShow={() => setShow(show === d.id ? 0 : d.id)} act={act} />)}</ol>
}
function Row({ d, group, row, now, show, onShow, act }: { d: CampDay; group: string; row: DayRow; now: boolean; show: boolean; onShow: () => void; act: Act }) {
  const on = row.is_open, end = on && row.home_open, set = (p: Partial<DayRow>) => void act(sb.from('group_days').update(p).eq('group_id', group).eq('day', d.id))
  return <li className={`card ${now ? '!border-lamp !border-2' : ''}`}><div className="flex flex-wrap items-center gap-3 p-4 sm:px-5"><button onClick={onShow} aria-expanded={show} className="flex min-h-12 min-w-[240px] flex-1 items-center gap-3 text-left"><ChevronDown className={`shrink-0 text-royal transition-transform ${show ? '' : '-rotate-90'}`} /><span><b className="block text-xl leading-tight">{d.id}-күн. {d.title}</b><span className="text-mute">{on ? (now ? 'Бүгінгі күн, оқушыға ашық' : 'Оқушыға ашық') : 'Жабық'}{end && ', үй тапсырмасы берілді'}</span></span></button>
      <button className={`btn !min-h-11 ${on ? 'btn-soft' : 'btn-primary'}`} data-testid={`open-${d.id}`} onClick={() => set({ is_open: !on })}>{on ? <><Lock size={18} />Жабу</> : <><LockOpen size={18} />Ашу</>}</button>
      <Link className="btn btn-lamp !min-h-11" to={`/teacher/lesson/${d.id}?g=${group}`} data-testid={`teach-${d.id}`}><Presentation size={18} />Сабақты өткізу</Link>
      {on && <button className={`btn !min-h-11 ${end ? 'btn-soft' : 'btn-good'}`} data-testid={`end-${d.id}`} onClick={() => set({ home_open: !end })}>{end ? <Check size={18} /> : <House size={18} />}{end ? 'Үй тапсырмасын жабу' : 'Үй тапсырмасын ашу'}</button>}</div>
    {show && <div className="grid gap-7 border-t border-line p-5 sm:p-6"><p className="text-lg"><b>Жоба:</b> {d.result}. <b>Үйренеді:</b> {d.learn.join(', ').toLowerCase().replace('arduino uno', 'Arduino UNO')}.</p>
      <section><h3 className="mb-2 text-xl">Эфир жоспары</h3><Notes d={d} /></section>
      <section><h3 className="mb-2 text-xl">Үй тапсырмасы: {d.home.title}</h3><p>{d.home.text} Идеялар: {d.home.ideas.join(', ').toLowerCase()}.</p><ul className="mt-2 list-disc pl-5">{d.home.must.map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-2"><b>Үлкендерге қосымша:</b> {d.home.extra}</p></section></div>}</li>
}
/** Сценарийдің мұғалімге арналған түсіндірмесі: экран бөліскен бетте бұл көрінбейді */
function Notes({ d }: { d: CampDay }) {
  let t = 0
  return <ol className="divide-y divide-line">{scriptOf(d).map((s) => { const from = t; t += s.minutes; return <li key={s.id} className="grid gap-x-4 py-3 sm:grid-cols-[84px_minmax(0,1fr)]"><b className="tabular-nums text-royal">{from}–{t} мин</b><div><b>{s.title}</b><p>{s.say}</p></div></li> })}</ol>
}
/** Мұғалімнің сабағы: балалар көретін бет. Экранын бөлісіп, тапсырмаларды бірге орындайды */
function Teach({ n, group }: { n: number; group: string }) {
  const d = campDay(n), nav = useNavigate(), [at, setAt] = useState(0), [ok, setOk] = useState<string[]>([])
  if (!d || !group) return <Navigate to="/teacher" replace />
  return <Lesson day={d} corner={<AirLink group={group} />} lab={d.lab === 'circuit' ? '/teacher/circuit' : `/teacher/code/teacher-${d.id}`} at={at} ok={ok} onAt={setAt} onOk={(id) => setOk((x) => [...x, id])} onBack={() => nav(`/teacher?g=${group}`)} />
}
const online = (t: string | null) => !!t && Date.now() - Date.parse(t) < 90000
function Kids({ g, groups, pupils, act }: { g: Group; groups: Group[]; pupils: Pupil[]; act: Act }) {
  const nav = useNavigate(), [n, setN] = useState(today(openDays(g)) || 1), d = campDay(n)!, [names, setNames] = useState(''), [del, setDel] = useState<Pupil | null>(null), [redo, setRedo] = useState(''), again = pupils.find((p) => p.id === redo), [copied, setCopied] = useState(''), [plain, setPlain] = useState('')
  const list = names.split('\n').map((x) => x.trim().slice(0, 24)).filter(Boolean), sent = pupils.filter((p) => p.marks.some((m) => m.day === n && m.sent_at)).length
  const url = (p: Pupil) => `${location.origin}${import.meta.env.BASE_URL}my#${p.code}`
  // Браузер көшіруге рұқсат бермесе, сілтеме терезеде көрсетіледі
  const copy = async (id: string, text: string) => { try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied((x) => (x === id ? '' : x)), 2500) } catch { setPlain(text) } }
  const remove = async (p: Pupil) => {
    if (p.projects.length) { const { error } = await sb.storage.from('projects').remove(p.projects.map((f) => `${p.id}/${f.id}.sb3`)); if (error) return act(Promise.resolve({ error })) }
    return act(sb.from('students').delete().eq('id', p.id))
  }
  return <><div className="mb-3 flex flex-wrap items-center gap-2">{camp.map((x) => <button key={x.id} aria-pressed={x.id === n} onClick={() => setN(x.id)} className={`min-h-11 rounded-xl border px-4 font-semibold ${x.id === n ? 'border-royal bg-ice text-royal' : 'border-line bg-white hover:border-[#c3d1ee]'}`}>{x.id}-күн</button>)}<b className="ml-auto">{`${n}-күн тапсырмасын ${sent} бала тапсырды`}</b></div>
    <ul className="grid gap-2">{pupils.map((p) => { const m = p.marks.find((x) => x.day === n), k = m?.steps.length ?? 0, next = d.steps.findIndex((_, i) => !m?.steps.includes(i)), has = (x: string) => p.projects.some((f) => f.id === x)
      return <li key={p.id} data-pupil={p.name} className="grid items-center gap-x-4 gap-y-2 card p-3 sm:px-5 lg:grid-cols-[minmax(0,1fr)_150px_144px_570px]"><span className="min-w-0"><b className="block text-lg leading-tight">{p.name}</b><span className={`text-sm font-bold ${online(p.last_seen) ? 'text-good' : 'text-mute'}`}>{online(p.last_seen) ? 'Қазір сайтта' : p.last_seen ? `Соңғы рет: ${new Date(p.last_seen).toLocaleString('ru', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Әлі кірмеген'}</span></span>
        <span className=""><b className="block tabular-nums">{`Эфир: ${k} / ${d.steps.length} қадам`}</b><span className="text-sm text-mute">{k ? (next < 0 ? 'Бәрі дайын' : `Қазір: ${d.steps[next].title}`) : 'Бастамаған'}</span></span><span className={`font-bold ${m?.sent_at ? 'text-good' : 'text-mute'}`}>{m?.sent_at ? 'Үй жұмысы тапсырылды' : `Үй жұмысы: ${m?.must.length ?? 0} / ${d.home.must.length}`}</span>
        <span className="flex flex-wrap gap-1 lg:justify-end">{([[`s-${labName(n, 'camp', m?.round)}`, 'Эфир'], [`s-${labName(n, 'home', m?.round)}`, 'Үй']] as const).filter(([x]) => has(x)).map(([x, t]) => <button key={x} className="btn btn-soft !min-h-11 !px-3" onClick={() => nav(`/teacher/${p.id}/${x}?g=${g.id}`)} title="Жобасын ашып көру"><Play size={17} />{t}</button>)}
          <button className="btn btn-soft !min-h-11 !px-3" onClick={() => void copy(p.id, url(p))} title={`Код: ${showCode(p.code)}`} data-testid="link">{copied === p.id ? <Check size={17} /> : <LinkIcon size={17} />}{copied === p.id ? 'Көшірілді' : 'Сілтемені көшіру'}</button>{groups.length > 1 && <select className="min-h-11 rounded-xl border border-line bg-white px-2 font-semibold" value={g.id} onChange={(e) => void act(sb.from('students').update({ group_id: e.target.value }).eq('id', p.id))} aria-label={`${p.name}: тобын ауыстыру`} title="Басқа топқа ауыстыру">{groups.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}<button className="btn btn-soft !min-h-11 !px-3" onClick={() => setRedo(p.id)} aria-label={`${p.name}: ${n}-күнді қайта бастау`} data-testid="redo"><RotateCcw size={17} />Қайта бастау</button><button className="icon-btn danger-ink" onClick={() => setDel(p)} aria-label={`${p.name} дегенді өшіру`}><Trash2 size={18} /></button></span></li> })}</ul>
    {pupils.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"><button className="btn btn-primary !min-h-11" onClick={() => void copy('all', pupils.map((p) => `${p.name}: ${url(p)}`).join('\n'))} data-testid="links">{copied === 'all' ? <Check size={18} /> : <Copy size={18} />}{copied === 'all' ? 'Көшірілді' : 'Бәрінің сілтемесін көшіру'}</button><p className="min-w-0 flex-1 basis-72 text-mute">Бала сілтемені ашса, бірден өз бетіне кіреді. Әр сілтемені тек сол баланың өзіне жібер.</p></div>}
    {['localhost', '127.0.0.1'].includes(location.hostname) && <p className="mt-3 rounded-2xl bg-warn-soft p-4 font-bold text-warn">Сайт әзірге тек осы компьютерде ашық. Балаларға сілтемені сайт интернетке қойылған соң көшіріп жібер.</p>}
    <Modal open={!!plain} onClose={() => setPlain('')} title="Сілтемені осыдан көшір"><textarea className="field min-h-40" readOnly value={plain} onFocus={(e) => e.currentTarget.select()} aria-label="Сілтеме" /></Modal>
    <form className="mt-7 card max-w-xl p-5" onSubmit={(e) => { e.preventDefault(); if (list.length) void act(sb.from('students').insert(list.map((name) => ({ name, group_id: g.id })))).then((ok) => ok && setNames('')) }}><label className="block text-lg font-extrabold">{`«${g.name}» тобына бала қосу`}<textarea className="field mt-1 min-h-28" value={names} onChange={(e) => setNames(e.target.value)} placeholder={'Айша\nНұрлан Б.'} /></label><p className="mt-1 text-mute">Әр жолға бір бала. Толық аты-жөнін жазбаған дұрыс, аты жеткілікті.</p><button className="btn btn-primary mt-3" disabled={!list.length}>{list.length > 1 ? `${list.length} баланы қосу` : 'Қосу'}</button></form>
    <Modal open={!!again} onClose={() => setRedo('')} title={`${again?.name}: ${n}-күнді қайта бастау`} wide>{again && <Again key={`${again.id}-${n}`} p={again} d={d} act={act} />}</Modal>
    <Confirm open={!!del} onClose={() => setDel(null)} title={`${del?.name} дегенді өшіреміз бе?`} text="Коды, белгілері және сервердегі барлық жобасы біржола өшеді." yes="Иә, өшіру" onYes={() => { if (del) void remove(del) }} /></>
}
/** Баланың прогресін қайта бастау: күн түгел не жеке тапсырма. Баланың жобасы өшпейді */
function Again({ p, d, act }: { p: Pupil; d: CampDay; act: Act }) {
  const m = p.marks.find((x) => x.day === d.id), [sure, setSure] = useState(false), [wait, setWait] = useState(false), [note, setNote] = useState('')
  const go = async (kind: 'day' | 'step' | 'must' | 'sent', item?: number) => {
    setWait(true); setNote('')
    const ok = await act(sb.rpc('camp_redo', { p_student: p.id, p_day: d.id, p_kind: kind, p_item: item ?? null }))
    setWait(false); setSure(false); setNote(ok ? (kind === 'day' ? 'Дайын. Бала күнді басынан бастайды.' : 'Дайын. Бала осыны қайта жасайды.') : 'Өзгеріс сақталмады. Қайта көр.')
  }
  const row = (kind: 'step' | 'must', text: string, i: number, on?: boolean) => <li key={text} className="flex min-h-12 items-center gap-3"><span className={`grid w-6 shrink-0 place-items-center ${on ? 'text-good' : 'text-mute'}`}>{on ? <Check size={18} strokeWidth={4} /> : i + 1}</span><span className="min-w-0 flex-1 leading-tight">{text}</span>{on ? <button className="btn btn-soft !min-h-10 !px-3" disabled={wait} onClick={() => void go(kind, i)} data-testid={`redo-${kind}-${i}`}>Қайта жасату</button> : <span className="text-mute">Орындалмаған</span>}</li>
  return <div className="grid gap-6"><section className="rounded-2xl bg-ice p-4"><h3 className="text-lg">Күнді басынан бастау</h3><p className="mt-1">Сабақ пен үй тапсырмасының белгілері 0 болады, зертхана таза жобадан басталады. Баланың ескі жобасы өшпейді, «Жобаларым» бетінде қалады.</p>
      {sure ? <div className="mt-3 flex flex-wrap items-center gap-2"><b>{`${d.id}-күн 0-ден басталсын ба?`}</b><button className="btn btn-primary !min-h-11" disabled={wait} onClick={() => void go('day')} data-testid="redo-yes">Иә, қайта бастау</button><button className="btn btn-soft !min-h-11" onClick={() => setSure(false)}>Болдырмау</button></div> : <button className="btn btn-primary mt-3 !min-h-11" disabled={wait} onClick={() => setSure(true)} data-testid="redo-day"><RotateCcw size={18} />Күнді 0-ден бастау</button>}</section>
    {note && <p role="status" className="rounded-2xl bg-page p-3 font-bold">{note}</p>}
    <section><h3 className="mb-1 text-lg">Сабақтағы тапсырмалар</h3><ul className="divide-y divide-line">{d.steps.map((s, i) => row('step', s.title, i, m?.steps.includes(i)))}</ul></section>
    <section><h3 className="mb-1 text-lg">Үй тапсырмасы</h3><ul className="divide-y divide-line">{d.home.must.map((x, i) => row('must', x, i, m?.must.includes(i)))}</ul>{m?.sent_at && <button className="btn btn-soft mt-3 !min-h-11" disabled={wait} onClick={() => void go('sent')} data-testid="redo-sent">Тапсырылған үй жұмысын балаға қайтару</button>}</section></div>
}
/** Баланың жобасын көру. Мұнда өзгерткені балаға сақталмайды */
function Work({ student, id, group }: { student: string; id: string; group: string }) {
  const nav = useNavigate(), frame = useRef<HTMLIFrameElement>(null), [state, setState] = useState<'load' | 'ok' | 'bad'>('load'), [title, setTitle] = useState('')
  useEffect(() => { void sb.from('projects').select('name, students(name)').eq('student_id', student).eq('id', id).maybeSingle().then(({ data }) => { if (data) setTitle(`${(data.students as unknown as { name: string }).name}: ${data.name}`) }) }, [student, id])
  const start = async () => {
    const lab = frame.current?.contentWindow?.lab, { data } = await sb.storage.from('projects').download(`${student}/${id}.sb3`)
    try { if (!lab || !data) throw new Error('file'); await lab.open(data, () => {}); setState('ok') } catch (e) { console.error(e); setState('bad') }
  }
  return <div className="flex h-dvh flex-col bg-page"><header className="flex items-center gap-3 border-b border-line bg-white px-3 py-2"><button className="icon-btn" onClick={() => nav(`/teacher?g=${group}`)} aria-label="Оралу"><ArrowLeft /></button><h1 className="min-w-0 flex-1 truncate text-xl">{title}</h1><span className="text-sm font-bold text-mute">Тек көру: өзгерісің сақталмайды</span></header>
    <div className="relative min-h-0 flex-1"><iframe ref={frame} src={fresh('scratch-editor/index.html')} title="Баланың жобасы" className="h-full w-full" onLoad={() => void start()} />{state !== 'ok' && <div className="absolute inset-0 grid place-items-center bg-page">{state === 'load' ? <Loading text="Жоба ашылып жатыр…" /> : <b className="text-xl">Жоба ашылмады.</b>}</div>}</div></div>
}
