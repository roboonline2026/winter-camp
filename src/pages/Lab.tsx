import { useEffect } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Check, Hammer, Mountain } from 'lucide-react'
import { useApp, useHero } from '@/app/store'
import { chapters, levelById, levelFor, levels, targetFor } from '@/content/levels'
import { countLevels } from '@/content/achievements'
import { LevelPlay } from '@/engine/program/LevelPlay'
import { Bar, HeroImage, Loading, Stars } from '@/components/ui'
import { WinterCity } from '@/components/scenery'

export function NeedHero() {
  return <div className="relative grid min-h-dvh place-items-center overflow-hidden"><WinterCity lit={0.1} className="absolute inset-0 h-full w-full" dim={0.3} /><div className="relative m-5 max-w-md rounded-[28px] bg-white p-8 text-center"><svg viewBox="0 0 200 200" className="mx-auto w-32" aria-hidden><g fill="none" stroke="#1F41BC" strokeWidth="7" strokeDasharray="4 14" strokeLinecap="round"><circle cx="100" cy="58" r="36" /><path d="M48 182q0-78 52-78t52 78z" /></g></svg><h1 className="mt-3 text-3xl">Алдымен кейіпкеріңді сал</h1><p className="mt-2 text-lg text-mute">Деңгейлерде дайын кейіпкер жоқ. Кристалдарды сен салған кейіпкер жинайды.</p><Link to="/sprite" className="btn btn-primary mt-5">Кейіпкер салу</Link></div></div>
}
export function LabMap() {
  const { levels: prog, profile } = useApp(), { hero, loaded } = useHero()
  if (!loaded) return <Loading />
  if (!hero.ready) return <NeedHero />
  const done = countLevels({ levels: prog }), target = targetFor[profile?.age ?? '10-11'], cur = levels.find((l) => !prog[l.id]?.doneAt)?.id
  return <div className="page"><div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-4xl">Бағдарламалау зертханасы</h1><p className="mt-2 text-lg text-mute">{done >= target ? `Бүгінгі мақсатың орындалды: ${done} деңгей. Қалғанын да байқап көр!` : `Бүгінгі мақсат – ${target} деңгей. Өткенің: ${done}.`}</p></div><Link to="/creator" className="btn btn-soft"><Hammer size={20} />Өз деңгейімді жасау</Link></div>
    <Bar value={done / target} label="Бүгінгі мақсат" color="bg-good" />
    <div className="mt-8 grid gap-5">{chapters.map((c) => { const ls = levels.filter((l) => l.chapter === c.id), d = ls.filter((l) => prog[l.id]?.doneAt).length, extra = c.id === 7; return <section key={c.id} className={`rounded-[28px] p-5 sm:p-6 ${extra ? 'bg-navy text-white' : 'bg-ice'}`}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><div><h2 className="flex items-center gap-2 text-2xl">{extra && <Mountain />}{c.title}</h2><p className={extra ? 'text-[#c3d1f8]' : 'text-mute'}>{c.text}</p></div><b className="tabular-nums">{d} / {ls.length}</b></div>
      <ol className="grid grid-cols-[repeat(auto-fill,minmax(148px,1fr))] gap-3">{ls.map((l) => { const p = prog[l.id], ok = !!p?.doneAt, now = l.id === cur; return <li key={l.id}><Link to={`/lab/${l.id}`} aria-label={`${l.id}-деңгей. ${l.title}${ok ? `, өтілді, ${p.stars} жұлдыз` : ''}`} className={`relative flex h-full min-h-[104px] flex-col justify-between rounded-[20px] border-[3px] bg-white p-3 text-navy transition-transform hover:-translate-y-0.5 ${now ? 'border-lamp' : ok ? 'border-good' : 'border-transparent'}`}>
        <span className="flex items-center justify-between"><b className="text-2xl tabular-nums text-royal">{l.id}</b>{ok ? <Check className="text-good" strokeWidth={3.5} size={22} /> : now ? <HeroImage className="h-11 w-11" alt="Сен осындасың" /> : null}</span><span className="text-[15px] font-bold leading-tight">{l.title}</span>{ok && <Stars n={p.stars} size={16} />}</Link></li> })}</ol></section> })}</div></div>
}
export function LabLevel() {
  const { id = '' } = useParams(), base = levelById(+id), app = useApp(), { hero, loaded } = useHero()
  const age = app.profile?.age ?? '10-11', p = app.levels[+id]
  const done = countLevels(app)
  useEffect(() => { if (done >= targetFor[age]) app.completeActivity('levels', { xp: 60, crystals: 5 }) }, [done, age]) // eslint-disable-line
  if (!base) return <Navigate to="/lab" replace />
  if (!loaded) return <Loading />
  if (!hero.ready) return <NeedHero />
  const level = levelFor(base, age), key = `${id}-${age}`
  return <LevelPlay key={key} level={level} initial={p?.ageKey === age ? p.program : null} onProgram={(pr) => app.saveProgram(base.id, pr, age)} onFail={() => app.failLevel(base.id)} onWin={(w) => app.winLevel(base.id, w)}
    backTo="/lab" backLabel="Деңгейлер картасы" next={levelById(base.id + 1) ? { label: 'Келесі деңгей', to: `/lab/${base.id + 1}` } : { label: 'Өз деңгейімді жасау', to: '/creator' }} />
}
