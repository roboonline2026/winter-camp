import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useApp } from '@/app/store'
import type { AgeGroup } from '@/app/types'
import { WinterCity } from '@/components/scenery'
import { Pic, Spark } from '@/components/ui'

export function Welcome() {
  const nav = useNavigate(), { profile } = useApp()
  return <main className="relative min-h-dvh overflow-hidden bg-navy"><WinterCity lit={0.35} className="absolute inset-0 h-full w-full" /><i className="scrim" />
    <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-5 py-6 sm:px-8"><div className="w-fit rounded-2xl bg-white px-4 py-2.5"><img src="/brand/logo.png" alt="genius_lab" className="h-9 sm:h-11" /></div>
      <div className="mt-[7vh] max-w-2xl text-white"><h1 className="text-[clamp(2.6rem,7vw,4.6rem)]">Қарлы қазына</h1><p className="mt-4 max-w-xl text-xl font-bold sm:text-2xl">Қысқы қаланың шамдары сөніп барады. Кейіпкеріңді сал, оған команда бер де, кристалдарды қайтар.</p>
        <div className="mt-7 flex flex-wrap gap-3"><button className="btn btn-lamp !min-h-14 !px-8 text-xl" onClick={() => nav(profile ? '/home' : '/age')} data-testid="start">{profile ? 'Жалғастыру' : 'Саяхатты бастау'}<ArrowRight /></button></div>
        <p className="mt-5 font-bold text-[#cbd8fb]">Қысқы лагерь · 5 күн · 7–13 жас</p></div></div></main>
}
const ages: { id: AgeGroup; title: string; text: string; pic: string }[] = [
  { id: '7-9', title: '7–9 жас', text: 'Батырмалар ірірек, көмек жиірек. Бүгінгі мақсат – 15 деңгей.', pic: 'rabbit' }, { id: '10-11', title: '10–11 жас', text: 'Орташа карталар мен тапсырмалар. Бүгінгі мақсат – 22 деңгей.', pic: 'fox' }, { id: '12-13', title: '12–13 жас', text: 'Үлкен карталар, көбірек дербестік. Бүгінгі мақсат – 30 деңгей.', pic: 'astronaut' }]
export function Age() {
  const nav = useNavigate(), { profile, setProfile, setSettings } = useApp()
  const [age, setAge] = useState<AgeGroup | null>(profile?.age ?? null), [name, setName] = useState(profile?.nickname ?? '')
  if (profile) return <Navigate to="/home" replace />
  const ok = age && name.trim()
  return <main className="min-h-dvh bg-ice px-4 py-8"><form className="mx-auto max-w-4xl" onSubmit={(e) => { e.preventDefault(); if (!ok) return; setProfile({ age, nickname: name.trim(), startedAt: new Date().toISOString() }); setSettings({ largeUi: age === '7-9' }); nav('/home') }}>
    <div className="mb-6 flex items-center gap-4"><Spark className="w-20 shrink-0" /><div><h1 className="text-3xl sm:text-4xl">Сәлем! Мен – Ұшқынмын.</h1><p className="mt-1 text-lg text-mute">Саған жол көрсетемін. Алдымен танысып алайық.</p></div></div>
    <h2 className="mb-3 text-2xl">Жасың нешеде?</h2><div className="grid gap-3 sm:grid-cols-3">{ages.map((a) => <button type="button" key={a.id} aria-pressed={age === a.id} onClick={() => setAge(a.id)} className={`flex items-center gap-4 rounded-[26px] border-4 bg-white p-4 text-left sm:block sm:text-center ${age === a.id ? 'border-royal' : 'border-transparent'}`}><Pic id={a.pic} className="w-24 shrink-0 sm:mx-auto sm:w-36" /><span><b className="block text-2xl">{a.title}</b><span className="text-mute">{a.text}</span></span></button>)}</div>
    <label className="mt-7 block text-2xl font-extrabold">Сені қалай атаймыз?<input className="field mt-3 !min-h-14 text-xl" value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder="Лақап атың" autoComplete="off" /></label><p className="mt-2 text-mute">Шын аты-жөніңді емес, лақап ат жаз. Деректер тек осы құрылғыда сақталады.</p>
    <button className="btn btn-primary mt-6 !min-h-14 w-full text-xl sm:w-auto sm:px-10" disabled={!ok}>Дайынмын<ArrowRight /></button></form></main>
}
