import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, Car, Check, CloudSun, Construction, Copy, CreditCard, Download, ExternalLink, Fan, Grid3x3, Hand, type LucideIcon } from 'lucide-react'
import { useApp, useHero } from '@/app/store'
import { courses, offer, parentMessage, suggest, type Teaser, teasers } from '@/content/offer'
import { days } from '@/content/days'
import { overall } from '@/content/progress'
import { countLevels } from '@/content/achievements'
import { Celebrate, HeroImage } from '@/components/ui'
import { download, svgToCanvas } from '@/engine/drawing/raster'
import { sfx } from '@/engine/sfx'

const safeUrl = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null } catch { return null } }

const icons: Record<Teaser['icon'], LucideIcon> = { fan: Fan, car: Car, crane: Construction, bot: Bot, clap: Hand, weather: CloudSun, grid: Grid3x3, card: CreditCard }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
const made = ['өз кейіпкерін салды', 'өз әлемін құрды', 'ойынына ереже қосты', 'толық ойын шығарды', 'Arduino схемаларын жинады']
/** Куәлікке тек нақты аяқталған күндер жазылады */
export function certificate(o: { name: string; done: number[]; levels: number; hero?: string; heroName?: string }) {
  const lines = o.done.map((d) => `${d}-күн: ${made[d - 1]}`)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850" font-family="'Rubik Variable', Rubik, 'Trebuchet MS', sans-serif"><rect width="1200" height="850" fill="#10205C"/><path d="M0 640L210 470 390 610 600 430 830 620 1010 500 1200 640V850H0z" fill="#1F41BC"/><rect x="50" y="50" width="1100" height="750" rx="40" fill="#fff"/>
<text x="110" y="138" font-size="30" font-weight="800" fill="#1F41BC">Genius Lab · Қысқы лагерь</text><text x="110" y="232" font-size="66" font-weight="900" fill="#10205C">Қатысу куәлігі</text><text x="110" y="318" font-size="56" font-weight="900" fill="#14845C">${esc(o.name)}</text>
${lines.map((l, i) => `<g><circle cx="126" cy="${388 + i * 52}" r="14" fill="#FFC93C"/><text x="156" y="${398 + i * 52}" font-size="30" font-weight="700" fill="#10205C">${esc(l)}</text></g>`).join('')}
<text x="110" y="${400 + Math.max(1, lines.length) * 52 + 26}" font-size="28" font-weight="700" fill="#50608F">Өткен бағдарламалау деңгейі: ${o.levels}</text>
${o.hero ? `<image href="${o.hero}" x="770" y="250" width="320" height="380" preserveAspectRatio="xMidYMax meet"/>` : ''}${o.heroName ? `<text x="930" y="690" font-size="30" font-weight="800" text-anchor="middle" fill="#10205C">${esc(o.heroName)}</text>` : ''}</svg>`
}
export default function Finale() {
  const s = useApp(), { hero } = useHero(), [party, setParty] = useState(false), [err, setErr] = useState(false)
  const done = days.filter((d) => (d.id === 5 ? s.activities.circuit?.done : overall(s, d.id) >= 1)).map((d) => d.id), full = done.length === 5, nick = s.profile?.nickname ?? ''
  const save = async () => {
    try { const c = await svgToCanvas(certificate({ name: nick, done, levels: countLevels(s), hero: hero.sprite?.url, heroName: hero.name }), 1200, 850); download(c.toDataURL('image/png'), `${nick || 'kualik'}-genius-lab.png`); setErr(false); setParty(true); sfx('win'); s.completeActivity('finale', { xp: 20 }) } catch { setErr(true) }
  }
  const pick = (id: string) => { s.setPicks(s.picks.includes(id) ? s.picks.filter((x) => x !== id) : [...s.picks.slice(-2), id]); sfx('tap') }
  return <div className="pb-28">{party && <Celebrate />}<section className="bg-navy text-white"><div className="mx-auto grid max-w-[1180px] items-center gap-6 px-5 py-9 sm:px-9 md:grid-cols-[minmax(0,1fr)_300px]"><div><h1 className="text-4xl sm:text-5xl">{full ? `${nick}, сен бес күнді аяқтадың!` : `${nick}, лагерьдің соңына жеттің!`}</h1>
    <ul className="mt-5 grid gap-2 text-lg font-bold">{days.map((d) => { const ok = done.includes(d.id); return <li key={d.id} className="flex items-center gap-3"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${ok ? 'bg-lamp text-navy' : 'bg-white/15'}`}>{ok ? <Check size={18} strokeWidth={3.6} /> : d.id}</span>{ok ? d.title : <Link className="underline decoration-2 underline-offset-4" to={`/live/${d.id}`}>{d.title}: әлі толық емес</Link>}</li> })}</ul>
    <button className="btn btn-lamp mt-6 text-lg" onClick={save} disabled={!done.length} data-testid="certificate"><Download size={20} />Куәлігімді жүктеу</button>{!done.length && <p className="mt-2 font-bold text-[#d3defb]">Куәлік бірінші күнді толық аяқтағанда ашылады.</p>}{err && <p role="alert" className="mt-2 font-bold">Сурет жасалмады. Қайтадан басып көр.</p>}</div>
    <div className="flex items-end justify-center gap-2 rounded-card bg-white/10 p-5">{hero.ready && <HeroImage className="h-48 w-40" />}</div></div></section>
    <div className="page !pb-0"><section><h2 className="text-3xl">Енді нағызын қолыңа ұстап көргің келе ме?</h2><p className="mt-2 max-w-3xl text-lg text-mute">Бүгін UNO-ны экранда жалғадың. Genius Lab курстарында сымды да, моторды да өз қолыңмен жинайсың. Қайсысы қызық? Үшеуіне дейін таңда.</p>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{teasers.map((t) => { const I = icons[t.icon], on = s.picks.includes(t.id); return <li key={t.id}><button data-teaser={t.id} aria-pressed={on} onClick={() => pick(t.id)} className={`flex h-full w-full flex-col items-start rounded-card border-2 p-4 text-left ${on ? 'border-lamp bg-[#fffaf0]' : 'border-line bg-white hover:border-[#c3d1ee]'}`}><span className="flex w-full items-start justify-between"><span className="grid h-14 w-14 place-items-center rounded-2xl text-white" style={{ background: courses.find((c) => c.id === t.course)!.color }}><I size={28} /></span>{on && <Check className="text-good" strokeWidth={3.6} />}</span><b className="mt-3 text-lg leading-tight">{t.title}</b><span className="mt-1 text-mute">{t.text}</span></button></li> })}</ul></section>
      <section className="mt-8 grid items-center gap-4 rounded-card bg-good-soft p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-8"><div><h2 className="text-2xl">Ұнаса, ата-анаңа көрсет</h2><p className="mt-1 text-lg">Таңдауың ата-анаға арналған бетте көрінеді. Курсқа жазылу міндетті емес. Ойының мен зертхана осында қала береді.</p></div><Link to="/parents" onClick={() => s.completeActivity('finale', { xp: 20 })} className="btn btn-primary" data-testid="to-parents">Ата-анама көрсету<ArrowRight size={20} /></Link></section>
      <div className="mt-6 flex flex-wrap gap-3"><Link to="/play/my" className="btn btn-soft">Ойынымды ойнау</Link><Link to="/circuit" className="btn btn-soft">Зертханаға оралу</Link><Link to="/home" onClick={() => s.completeActivity('finale', { xp: 20 })} className="btn btn-ghost">Басты бетке өту</Link></div></div></div>
}
/** Ата-ана бетіндегі курс ұсынысы */
export function Offer() {
  const { picks, profile } = useApp(), best = suggest(profile?.age), [copied, setCopied] = useState(''), url = safeUrl(offer.contactUrl), liked = teasers.filter((t) => picks.includes(t.id)), text = parentMessage({ course: best, picks })
  return <section className="mt-9 rounded-card border-2 border-line p-5 sm:p-7" id="offer"><p className="font-bold text-mute">Genius Lab курстарының жарнамасы</p><h2 className="mt-1 text-3xl">Лагерьден кейін не бар?</h2><p className="mt-2 max-w-3xl text-lg">Лагерьде бала Arduino UNO-ны экрандағы 3D зертханада жалғады. Курста өз қолымен нақты құрылғы құрастырады. Сабақтар алдын ала жазылған видеомен және аптасына бір тікелей онлайн кездесумен өтеді.</p>
    {liked.length > 0 && <p className="mt-4 rounded-2xl bg-good-soft p-4 text-lg font-bold">Балаңызға ұнағаны: {liked.map((t) => `${t.title.toLowerCase()} (${t.course}, ${t.lesson}-сабақ)`).join(', ')}.</p>}
    <div className="mt-5 grid gap-4 md:grid-cols-2">{courses.map((c) => <article key={c.id} className="card p-5"><div className="flex flex-wrap items-center gap-2"><h3 className="text-2xl" style={{ color: c.color }}>{c.id}</h3>{c.id === best && <span className="rounded-full bg-lamp px-3 py-1 text-sm font-extrabold">Балаңыздың жасына сай</span>}</div><p className="font-extrabold">{c.ages} · {c.lessons} сабақ · онлайн</p><p className="mt-3 text-lg font-bold">{c.title}</p><p className="mt-1">{c.text}</p><p className="mt-2">{c.end}</p><p className="mt-2 text-mute">{c.kit}</p>{c.price && <p className="mt-3 text-2xl font-extrabold">{c.price}</p>}</article>)}</div>
    <p className="mt-4 text-mute">Үйде интернет пен жинаққа үйлесімді компьютер қажет. START-ты бітірген бала PRO-ны 11-сабақтан жалғастырады.</p>{offer.discount && <p className="mt-3 text-lg font-extrabold text-good">{offer.discount}</p>}
    <div className="mt-5 rounded-2xl bg-ice p-4 print:hidden"><b>Дайын хабарлама</b><p className="mt-1">{text}</p><div className="mt-3 flex flex-wrap gap-3"><button className="btn btn-primary" onClick={() => { navigator.clipboard.writeText(text).then(() => setCopied('Көшірілді. Енді хабарламаға қойып жіберіңіз.')).catch(() => setCopied('Көшірілмеді. Мәтінді белгілеп, қолмен көшіріңіз.')) }}><Copy size={19} />Мәтінді көшіру</button>{url && <a className="btn btn-lamp" href={url} target="_blank" rel="noreferrer">{offer.contactLabel}<ExternalLink size={19} /></a>}</div>{copied && <p role="status" className="mt-2 font-bold">{copied}</p>}</div></section>
}
