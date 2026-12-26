import { useRef } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, PartyPopper, Video } from 'lucide-react'
import { useCamp } from '@/app/camp'
import { useApp } from '@/app/store'
import { campDay, labUrl } from '@/content/camp'
import { sfx } from '@/engine/sfx'
import { Box } from './Home'

export const safeUrl = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null } catch { return null } }
/** Google Meet-ті беттің ішіне қоюға болмайды, сондықтан экранның сол жағында бөлек терезеде ашылады */
const openMeet = (url: string) => {
  const w = Math.max(420, Math.round(screen.availWidth * 0.34))
  const win = window.open('', 'genius-meet', `popup,left=0,top=0,width=${w},height=${screen.availHeight}`)
  if (win) { win.opener = null; win.location.href = url } else window.open(url, '_blank', 'noopener')
}
/** Эфир бөлмесі: сол жақта қадамдар, оң жақта зертхана */
export function Live() {
  const lab = useRef<HTMLIFrameElement>(null)
  const d = campDay(+(useParams().n ?? 0)), nav = useNavigate(), { open, steps, ended, toggle } = useCamp(), url = safeUrl(useApp((s) => s.settings.liveUrl))
  if (!d || !open.includes(d.id)) return <Navigate to="/home" replace />
  // Беттен шықпас бұрын зертханадағы соңғы өзгеріс сақталады
  const leave = async () => { if ((await lab.current?.contentWindow?.labFlush?.()) !== false) nav('/home') }
  const done = steps[d.id] ?? [], cur = d.steps.findIndex((_, i) => !done.includes(i)), all = cur < 0
  return <div className="flex min-h-dvh flex-col bg-ice lg:h-dvh"><header className="flex flex-wrap items-center gap-3 bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => void leave()} aria-label="Бүгінгі бетке оралу"><ArrowLeft /></button><h1 className="min-w-0 flex-1 text-xl sm:text-2xl">{d.title}</h1>
      {url ? <button className="btn btn-lamp !min-h-11" onClick={() => openMeet(url)}><Video size={20} />Мұғалімге қосылу</button> : <span className="font-bold text-mute">Эфир сілтемесі әлі қойылмаған</span>}</header>
    <main className="grid flex-1 gap-3 p-3 lg:min-h-0 lg:grid-cols-[290px_minmax(0,1fr)]">
      <section className="overflow-y-auto rounded-[24px] bg-white p-4"><h2 className="mb-3 text-xl">Қадамдар</h2><ol className="grid gap-2">{d.steps.map((s, i) => { const ok = done.includes(i); return <li key={s.title}><button role="checkbox" aria-checked={ok} onClick={() => { toggle('steps', d.id, i); if (!ok) sfx(done.length === d.steps.length - 1 ? 'win' : 'good') }} className={`flex w-full gap-3 rounded-2xl border-[3px] p-3 text-left ${i === cur ? 'border-lamp bg-[#fffaf0]' : ok ? 'border-transparent bg-good-soft' : 'border-transparent bg-ice'}`}><Box on={ok} /><span><b className="block text-lg leading-tight">{i + 1}. {s.title}</b><span className={ok ? 'sr-only' : 'mt-1 block text-[15px] text-mute'}>{s.text}</span></span></button></li> })}</ol>
        {all && <div className="mt-4 rounded-2xl bg-good-soft p-4"><p className="flex items-center gap-2 text-lg font-extrabold text-good"><PartyPopper />Нәтиже дайын!</p>{ended.includes(d.id) ? <button className="btn btn-good mt-3 w-full" onClick={() => void leave()}>Үй тапсырмасына өту</button> : <p className="mt-1">Жобаңды іске қосып, мұғалімге көрсет.</p>}</div>}</section>
      <iframe ref={lab} src={labUrl(d, 'camp')} title="Зертхана" allow="autoplay; fullscreen; microphone; camera" className="h-[85dvh] w-full rounded-[24px] bg-white lg:h-full" />
    </main></div>
}
