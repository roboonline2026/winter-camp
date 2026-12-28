import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp, useHero } from '@/app/store'
import { forget, sync, useCamp } from '@/app/camp'
import { setDark, useDark } from '@/app/theme'
import { showCode } from '@/app/cloud'
import { db } from '@/app/db'
import type { AgeGroup } from '@/app/types'
import { Confirm } from '@/components/ui'
import { sfx } from '@/engine/sfx'
import { hasBrowserVoice } from '@/engine/narration'

const Switch = ({ label, text, on, set }: { label: string; text?: string; on: boolean; set: (v: boolean) => void }) => <button role="switch" aria-checked={on} onClick={() => { set(!on); sfx('tap') }} className="flex w-full items-center justify-between gap-4 py-3 text-left"><span><b className="block text-lg">{label}</b>{text && <span className="text-mute">{text}</span>}</span><i className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? 'bg-good' : 'bg-[#b9c7e8]'}`}><i className={`absolute top-1 h-6 w-6 rounded-full bg-[#fff] transition-[left] ${on ? 'left-7' : 'left-1'}`} /></i></button>
export default function SettingsPage() {
  const { settings: s, setSettings: set, profile, setProfile, reset } = useApp(), nav = useNavigate(), dark = useDark(), [ask, setAsk] = useState(false), student = useCamp((c) => c.student), [err, setErr] = useState('')
  /** Алдымен бәрі серверге жетуі керек, сонда ғана осы компьютер тазаланады */
  const out = async () => {
    setErr('')
    const c = useCamp.getState()
    if (c.student && !((await sync()) && (await sync()))) return setErr('Интернет жоқ, жұмысың әлі серверге жетпеді. Қосылған соң қайта көр.')
    const wait = (await db.list()).some((p) => p.data.kind === 'scratch' && useCamp.getState().pushed[p.id] !== p.updatedAt)
    if (c.student && wait) return setErr('Кей жобаң серверге сыймады. «Жобаларым» бетінен файл етіп жүктеп ал да, өшіріп, қайта көр.')
    await db.clear(); useHero.getState().clear(); reset(); forget(); nav('/')
  }
  return <div className="page !max-w-3xl"><h1 className="text-4xl">Баптау</h1>
    <section className="mt-6 divide-y divide-line card px-5 py-2"><Switch label="Қараңғы түр" text="Кешке көзге жеңіл." on={dark} set={setDark} /><Switch label="Ойын дыбысы" on={s.sfx} set={(sfx) => set({ sfx })} /><Switch label="Диктор дауысы" text={hasBrowserVoice() ? 'Браузердегі қазақша дауыс қолданылады.' : 'Дауыс жазбалары әлі қосылмаған. Әзірге субтитрді оқып отыр.'} on={s.narration} set={(narration) => set({ narration })} /><Switch label="Субтитр" on={s.subtitles} set={(subtitles) => set({ subtitles })} /><Switch label="Қозғалысты азайту" text="Анимация көзге ауыр тисе, қос." on={s.reducedMotion} set={(reducedMotion) => set({ reducedMotion })} /><Switch label="Ірі мәтін мен батырмалар" on={s.largeUi} set={(largeUi) => set({ largeUi })} />
      <label className="block py-3 text-lg font-extrabold">Дыбыс деңгейі: {Math.round(s.volume * 100)}%<input type="range" min="0" max="1" step="0.05" value={s.volume} onChange={(e) => set({ volume: +e.target.value })} onPointerUp={() => sfx('good')} className="h-9 w-full accent-royal" /></label>
      <div className="py-3"><b className="mb-2 block text-lg">Түсіндіру жылдамдығы</b><div className="flex flex-wrap gap-2">{[0.8, 1, 1.25, 1.5].map((v) => <button key={v} aria-pressed={s.speed === v} onClick={() => set({ speed: v })} className={`min-h-11 rounded-2xl px-5 font-extrabold ${s.speed === v ? 'bg-royal text-white' : 'bg-white'}`}>{v}×</button>)}</div></div></section>
    <section className="mt-6 card p-5"><h2 className="text-2xl">Мен туралы</h2><label className="mt-3 block font-bold">Лақап атым<input className="field mt-1" value={profile?.nickname ?? ''} maxLength={16} onChange={(e) => setProfile({ nickname: e.target.value })} onBlur={(e) => !e.target.value.trim() && setProfile({ nickname: 'Зерттеуші' })} /></label><b className="mb-2 mt-4 block">Жасым</b><div className="flex flex-wrap gap-2">{(['7-9', '10-11', '12-13'] as AgeGroup[]).map((a) => <button key={a} aria-pressed={profile?.age === a} onClick={() => setProfile({ age: a })} className={`min-h-11 rounded-2xl px-5 font-extrabold ${profile?.age === a ? 'bg-royal text-white' : 'bg-white'}`}>{a.replace('-', '–')}</button>)}</div></section>
    <section className="mt-6 flex flex-wrap items-center gap-3"><Link to="/words" className="btn btn-soft">Сөздік</Link><Link to="/achievements" className="btn btn-soft">Жетістіктер</Link><Link to="/sprite" className="btn btn-soft">Кейіпкерім</Link></section>
    <section className="mt-6 card p-5"><h2 className="text-2xl">Ересектерге</h2><p className="mt-2 flex flex-wrap gap-x-5"><Link to="/parents" className="flex min-h-11 items-center font-extrabold text-royal underline decoration-2 underline-offset-4">Ата-анаға арналған бет</Link></p><button className="btn btn-danger mt-5" onClick={() => setAsk(true)}>Осы компьютерден шығу</button>{student && <p className="mt-3">Кіру коды: <b className="tabular-nums">{showCode(student.code)}</b></p>}{err && <p role="alert" className="mt-3 font-bold text-warn">{err}</p>}<p className="mt-5 text-sm text-mute">Зертхана ашық кодты <a className="font-bold underline" href="https://github.com/scratchfoundation/scratch-editor" target="_blank" rel="noreferrer">scratch-editor</a> бағдарламасының өзгертілген нұсқасына негізделген (<a className="font-bold underline" href={`${import.meta.env.BASE_URL}scratch-editor/vendor/LICENSE.txt`} target="_blank" rel="noreferrer">AGPL-3.0</a>). Genius Lab-тың Scratch қорымен байланысы жоқ.</p></section>
    <Confirm open={ask} onClose={() => setAsk(false)} title="Осы компьютерден шығамыз ба?" text="Зертхана жобаларың серверде қалады, кодыңмен қайта кірсең, ашылады. Ал кейіпкерің, суреттерің, деңгейлерің мен жұлдыздарың тек осы компьютерде сақталған, олар өшеді." yes="Иә, шығу" onYes={() => void out()} /></div>
}
