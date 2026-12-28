import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { pull, signIn, sync, useCamp } from '@/app/camp'
import { cleanCode, cloud, showCode, type Snapshot } from '@/app/cloud'
import { db } from '@/app/db'
import { useApp, useHero } from '@/app/store'
import { WinterCity } from '@/components/scenery'
import { LangSwitch } from '@/i18n/LangSwitch'
import { ThemeSwitch } from '@/components/ThemeSwitch'
import { Confirm, Loading, Spark } from '@/components/ui'

export function Welcome() {
  const nav = useNavigate(), ready = !!useApp((s) => s.profile) && !!useCamp((s) => s.student)
  return <main className="flex min-h-dvh flex-col bg-page"><header className="border-b border-line bg-white"><div className="mx-auto flex h-20 max-w-[1500px] items-center justify-between gap-3 px-5 sm:px-10"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="genius_lab" className="h-9 sm:h-11" /><span className="flex items-center gap-2"><LangSwitch /><ThemeSwitch /></span></div></header>
    <div className="mx-auto grid w-full max-w-[1500px] flex-1 items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16"><div><h1 className="text-[clamp(2.5rem,4.6vw,4rem)]">Қарлы қазына</h1><p className="mt-5 max-w-lg text-lg text-mute sm:text-[22px] sm:leading-[1.6]">Қысқы қаланың шамдары сөніп барады. Кейіпкеріңді сал, оған команда бер де, кристалдарды қайтар.</p>
      <button className="btn btn-lamp mt-8 !min-h-14 min-w-[250px] !justify-between !px-6 text-lg" onClick={() => nav(ready ? '/home' : '/my')} data-testid="start">{ready ? 'Жалғастыру' : 'Саяхатты бастау'}<ArrowRight size={22} /></button><p className="mt-6 text-mute">Қысқы лагерь · 5 күн · 7–13 жас</p></div>
      <div className="aspect-[5/4] overflow-hidden rounded-card border-2 border-white bg-navy shadow-[0_0_0_1px_var(--color-line)] max-lg:max-h-[46vh] max-lg:w-full"><WinterCity lit={0.6} className="h-full w-full" /></div></div></main>
}
/** Баланың жеке сілтемесі: /my#код. Код соңында тұрады, сондықтан сайттың серверіне жіберілмейді */
export function Mine() {
  const { profile, setProfile } = useApp(), student = useCamp((s) => s.student), [link] = useState(() => cleanCode(location.hash))
  useEffect(() => { if (student && !profile) setProfile({ nickname: student.name }) }, [student, profile, setProfile])
  // Компьютерде басқа бала кіріп тұрса да, сілтеме өз иесінің бетін ашады
  if (!student || (link.length === 10 && link !== student.code)) return <Enter />
  return profile ? <Navigate to="/home" replace /> : <Loading />
}
/** Сілтеме ашылса, өзі кіреді. Сілтемесі жоқ бала кодын қолмен жазады */
function Enter() {
  const nav = useNavigate(), { setProfile, reset } = useApp(), [code, setCode] = useState(() => cleanCode(location.hash)), [err, setErr] = useState(''), [wait, setWait] = useState(false), [auto, setAuto] = useState(() => code.length === 10), [other, setOther] = useState<Snapshot | null>(null), once = useRef(false), agreed = useRef(false)
  const enter = useCallback((r: Snapshot, c: string) => { setProfile({ nickname: r.name }); signIn(c, r); void pull().catch(() => {}) }, [setProfile])
  const go = useCallback(async (c: string, link = false) => {
    setWait(true); setErr('')
    try {
      const r = await cloud.enter(c), { owner } = useCamp.getState()
      if (!r) setErr(link ? 'Бұл сілтеме жарамайды. Мұғалімнен жаңасын сұра.' : 'Мұндай код жоқ. Цифрларды тексеріп, қайта теріп көр.')
      else if (owner && owner !== r.id) setOther(r)
      else enter(r, c)
    } catch { setErr('Байланыс жоқ. Интернетті тексеріп, қайта көр.') } finally { setWait(false); setAuto(false) }
  }, [enter])
  useEffect(() => {
    const read = () => { if (!location.hash) return; const c = cleanCode(location.hash); history.replaceState(history.state, '', location.pathname); setCode(c); if (c.length === 10) { setAuto(true); void go(c, true) } }
    if (!once.current) { once.current = true; read() }
    // Осы бет ашық тұрғанда сілтеме қайта қойылса, бет жаңармайды, тек соңы өзгереді
    addEventListener('hashchange', read); return () => removeEventListener('hashchange', read)
  }, [go])
  const submit = (e: FormEvent) => { e.preventDefault(); if (code.length === 10) void go(code) }
  /** Алдыңғы баланың жұмысы серверге жетпей тұрып өшірілмейді */
  const swap = async (r: Snapshot) => {
    setAuto(true)
    const safe = !useCamp.getState().student || ((await sync()) && (await sync()))
    if (!safe) { setAuto(false); return setErr('Бұл компьютердегі жұмыс әлі серверге жетпеді. Интернетті тексеріп, қайта көр.') }
    await db.clear(); useHero.getState().clear(); reset(); useCamp.setState({ steps: {}, must: {}, sent: {}, rev: {}, round: {}, redo: {}, scene: {}, dirty: [], pushed: {}, refused: {}, dropped: [] }); enter(r, code)
  }
  if (auto) return <Loading text="Бетің ашылып жатыр…" />
  return <main className="grid min-h-dvh place-items-center bg-page px-4 py-8"><form className="w-full max-w-lg card p-7 text-center sm:p-9" onSubmit={submit}><LangSwitch className="mb-4" /><Spark className="mx-auto w-20" /><h1 className="mt-2 text-3xl sm:text-4xl">Сәлем! Кодыңды жаз</h1><p className="mt-2 text-lg text-mute">Мұғалімің жіберген сілтемені ашсаң, код керек емес. Сілтемең болмаса, 10 цифрды жаз.</p>
    <input className="field mt-5 !min-h-16 text-center text-3xl tracking-wider tabular-nums" value={showCode(code)} onChange={(e) => { setCode(cleanCode(e.target.value)); setErr('') }} inputMode="numeric" autoComplete="off" aria-label="Код" placeholder="000 000 0000" autoFocus />
    {err && <p role="alert" className="mt-3 font-bold text-warn">{err}</p>}<button className="btn btn-primary mt-5 !min-h-14 w-full text-xl" disabled={code.length !== 10 || wait}>{wait ? 'Тексеріп жатырмын…' : 'Кіру'}<ArrowRight /></button></form>
    <Confirm open={!!other} onClose={() => { setOther(null); if (!agreed.current && useCamp.getState().student) nav('/home'); agreed.current = false }} title="Мұнда басқа баланың жұмысы бар" text="Жалғастырсаң, осы компьютердегі оның суреттері мен жобалары өшеді. Серверге жеткен жобалары қалады." yes="Жалғастыру" onYes={() => { agreed.current = true; if (other) void swap(other) }} /></main>
}
