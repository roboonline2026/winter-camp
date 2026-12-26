import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { pull, signIn, useCamp } from '@/app/camp'
import { cleanCode, cloud, showCode, type Snapshot } from '@/app/cloud'
import { db } from '@/app/db'
import { useApp, useHero } from '@/app/store'
import type { AgeGroup } from '@/app/types'
import { WinterCity } from '@/components/scenery'
import { Confirm, Pic, Spark } from '@/components/ui'

export function Welcome() {
  const nav = useNavigate(), ready = !!useApp((s) => s.profile) && !!useCamp((s) => s.student)
  return <main className="relative min-h-dvh overflow-hidden bg-navy"><WinterCity lit={0.35} className="absolute inset-0 h-full w-full" /><i className="scrim" />
    <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8"><div className="w-fit rounded-2xl bg-white px-4 py-2.5"><img src="/brand/logo.png" alt="genius_lab" className="h-9 sm:h-11" /></div>
      <div className="mt-[7vh] max-w-2xl text-white"><h1 className="text-[clamp(2.6rem,7vw,4.6rem)]">Қарлы қазына</h1><p className="mt-4 max-w-xl text-xl font-bold sm:text-2xl">Қысқы қаланың шамдары сөніп барады. Кейіпкеріңді сал, оған команда бер де, кристалдарды қайтар.</p>
        <div className="mt-7 flex flex-wrap gap-3"><button className="btn btn-lamp !min-h-14 !px-8 text-xl" onClick={() => nav(ready ? '/home' : '/age')} data-testid="start">{ready ? 'Жалғастыру' : 'Саяхатты бастау'}<ArrowRight /></button></div>
        <p className="mt-5 font-bold text-[#cbd8fb]">Қысқы лагерь · 5 күн · 7–13 жас</p></div></div></main>
}
const ages: { id: AgeGroup; title: string; text: string; pic: string }[] = [
  { id: '7-9', title: '7–9 жас', text: 'Батырмалар ірірек, көмек жиірек.', pic: 'rabbit' }, { id: '10-11', title: '10–11 жас', text: 'Орташа карталар мен тапсырмалар.', pic: 'fox' }, { id: '12-13', title: '12–13 жас', text: 'Үлкен карталар, көбірек дербестік.', pic: 'astronaut' }]
export function Age() {
  const profile = useApp((s) => s.profile), student = useCamp((s) => s.student)
  if (!student) return <Enter />
  return profile ? <Navigate to="/home" replace /> : <Years name={student.name} />
}
/** Мұғалім берген жеке кодпен кіру. Сілтеме арқылы келсе (/age#код), өзі толтырылады */
function Enter() {
  const { setProfile, reset } = useApp(), [code, setCode] = useState(() => cleanCode(location.hash)), [err, setErr] = useState(''), [wait, setWait] = useState(false), [other, setOther] = useState<Snapshot | null>(null), once = useRef(false)
  const enter = useCallback((r: Snapshot, c: string) => { if (useApp.getState().profile) setProfile({ nickname: r.name }); signIn(c, r); void pull().catch(() => {}) }, [setProfile])
  const go = useCallback(async (c: string) => {
    setWait(true); setErr('')
    try {
      const r = await cloud.enter(c), { owner } = useCamp.getState()
      if (!r) setErr('Мұндай код жоқ. Цифрларды тексеріп, қайта теріп көр.')
      else if (owner && owner !== r.id) setOther(r)
      else enter(r, c)
    } catch { setErr('Байланыс жоқ. Интернетті тексеріп, қайта көр.') } finally { setWait(false) }
  }, [enter])
  useEffect(() => { if (once.current) return; once.current = true; const c = cleanCode(location.hash); if (location.hash) history.replaceState(history.state, '', location.pathname); if (c.length === 10) void go(c) }, [go])
  const submit = (e: FormEvent) => { e.preventDefault(); if (code.length === 10) void go(code) }
  return <main className="grid min-h-dvh place-items-center bg-ice px-4 py-8"><form className="w-full max-w-lg rounded-[28px] bg-white p-7 text-center" onSubmit={submit}><Spark className="mx-auto w-20" /><h1 className="mt-2 text-3xl sm:text-4xl">Сәлем! Кодыңды жаз</h1><p className="mt-2 text-lg text-mute">Мұғалімің берген 10 цифр.</p>
    <input className="field mt-5 !min-h-16 text-center text-3xl tracking-wider tabular-nums" value={showCode(code)} onChange={(e) => { setCode(cleanCode(e.target.value)); setErr('') }} inputMode="numeric" autoComplete="off" aria-label="Код" placeholder="000 000 0000" autoFocus />
    {err && <p role="alert" className="mt-3 font-bold text-warn">{err}</p>}<button className="btn btn-primary mt-5 !min-h-14 w-full text-xl" disabled={code.length !== 10 || wait}>{wait ? 'Тексеріп жатырмын…' : 'Кіру'}<ArrowRight /></button></form>
    <Confirm open={!!other} onClose={() => setOther(null)} title="Мұнда басқа баланың жұмысы бар" text="Жалғастырсаң, осы компьютердегі оның суреттері мен жобалары өшеді. Серверге жеткен жобалары қалады." yes="Жалғастыру" onYes={() => { const r = other; if (r) void db.clear().then(() => { useHero.getState().clear(); reset(); useCamp.setState({ steps: {}, must: {}, sent: {}, dirty: [], pushed: {}, refused: {}, dropped: [] }); enter(r, code) }) }} /></main>
}
function Years({ name }: { name: string }) {
  const nav = useNavigate(), { setProfile, setSettings } = useApp()
  const pick = (age: AgeGroup) => { setProfile({ age, nickname: name, startedAt: new Date().toISOString() }); setSettings({ largeUi: age === '7-9' }); nav('/home') }
  return <main className="min-h-dvh bg-ice px-4 py-8"><div className="mx-auto max-w-4xl"><div className="mb-6 flex items-center gap-4"><Spark className="w-20 shrink-0" mood="happy" /><h1 className="text-3xl sm:text-4xl">Сәлем, {name}! Жасың нешеде?</h1></div>
    <div className="grid gap-3 sm:grid-cols-3">{ages.map((a) => <button key={a.id} onClick={() => pick(a.id)} className="flex items-center gap-4 rounded-[26px] border-4 border-transparent bg-white p-4 text-left hover:border-royal sm:block sm:text-center"><Pic id={a.pic} className="w-24 shrink-0 sm:mx-auto sm:w-36" /><span><b className="block text-2xl">{a.title}</b><span className="text-mute">{a.text}</span></span></button>)}</div></div></main>
}
