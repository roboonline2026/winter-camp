import { useState } from 'react'
import { Check, ChevronDown, House, Lock, LockOpen } from 'lucide-react'
import { today, useCamp } from '@/app/camp'
import { useApp } from '@/app/store'
import { camp, type CampDay, timeline } from '@/content/camp'
import { safeUrl } from './Camp'

/** Мұғалім беті. Әзірге рұқсаттар осы құрылғыда ғана сақталады; дерекқор қосылғанда барлық оқушыға таралады */
export default function Teacher() {
  const { open } = useCamp(), { settings, setSettings } = useApp(), n = today(open), [show, setShow] = useState(n || 1), bad = !!settings.liveUrl && !safeUrl(settings.liveUrl)
  return <div className="page !max-w-[1040px]"><header className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3"><img src="/brand/logo.png" alt="genius_lab" className="h-10" /><h1 className="flex-1 text-4xl">Мұғалім беті</h1></header>
    <p className="mb-6 rounded-2xl bg-warn-soft p-4 font-bold text-warn">Сынақ нұсқасы: осында ашқан күнің тек осы браузердегі оқушы бетіне әсер етеді. Барлық балаға таралуы дерекқор қосылғаннан кейін іске қосылады.</p>
    <label className="mb-8 block max-w-xl text-lg font-extrabold">Google Meet сілтемесі<input className="field mt-1" type="url" value={settings.liveUrl} placeholder="https://meet.google.com/…" onChange={(e) => setSettings({ liveUrl: e.target.value.trim() })} aria-invalid={bad} />{bad && <span className="mt-1 block text-base text-warn">Сілтеме https:// деп басталуы керек.</span>}</label>
    <h2 className="mb-3 text-2xl">Күндер</h2><ol className="grid gap-3">{camp.map((d) => <Row key={d.id} d={d} now={d.id === n} show={show === d.id} onShow={() => setShow(show === d.id ? 0 : d.id)} />)}</ol></div>
}
function Row({ d, now, show, onShow }: { d: CampDay; now: boolean; show: boolean; onShow: () => void }) {
  const { open, ended, setOpen, setEnded } = useCamp(), on = open.includes(d.id), end = ended.includes(d.id)
  return <li className={`rounded-[24px] border-[3px] bg-ice ${now ? 'border-lamp' : 'border-transparent'}`}><div className="flex flex-wrap items-center gap-3 p-4 sm:px-5"><button onClick={onShow} aria-expanded={show} className="flex min-h-12 min-w-[240px] flex-1 items-center gap-3 text-left"><ChevronDown className={`shrink-0 text-royal transition-transform ${show ? '' : '-rotate-90'}`} /><span><b className="block text-xl leading-tight">{d.id}-күн. {d.title}</b><span className="text-mute">{on ? (now ? 'Бүгінгі күн, оқушыға ашық' : 'Оқушыға ашық') : 'Жабық'}{end && ', үй тапсырмасы берілді'}</span></span></button>
      <button className={`btn !min-h-11 ${on ? 'btn-soft !bg-white' : 'btn-primary'}`} data-testid={`open-${d.id}`} onClick={() => setOpen(d.id, !on)}>{on ? <><Lock size={18} />Жабу</> : <><LockOpen size={18} />Ашу</>}</button>
      {on && <button className={`btn !min-h-11 ${end ? 'btn-soft !bg-white' : 'btn-good'}`} data-testid={`end-${d.id}`} onClick={() => setEnded(d.id, !end)}>{end ? <Check size={18} /> : <House size={18} />}{end ? 'Үй тапсырмасын жабу' : 'Үй тапсырмасын ашу'}</button>}</div>
    {show && <div className="grid gap-7 rounded-b-[21px] bg-white p-5 sm:p-6"><p className="text-lg"><b>Соңғы нәтиже:</b> {d.result}. <b>Үйренеді:</b> {d.learn.join(', ').toLowerCase().replace('arduino uno', 'Arduino UNO')}.</p>
      <section><h3 className="mb-2 text-xl">Эфир жоспары</h3><ol className="divide-y-2 divide-line">{timeline(d).map((t) => <li key={t.title} className="grid gap-x-4 py-3 sm:grid-cols-[84px_minmax(0,1fr)]"><b className="tabular-nums text-royal">{t.from}–{t.to} мин</b><div><b>{t.title}</b>{t.step && <><p><span className="font-bold text-mute">Көрсету:</span> {t.step.show}</p><p><span className="font-bold text-mute">Түсіндіру:</span> {t.step.why}</p></>}{!t.step && t.from === 0 && <p>{d.see.join('. ')}.</p>}</div></li>)}</ol></section>
      <section><h3 className="mb-2 text-xl">Үй тапсырмасы: {d.home.title}</h3><p>{d.home.text} Идеялар: {d.home.ideas.join(', ').toLowerCase()}.</p><ul className="mt-2 list-disc pl-5">{d.home.must.map((x) => <li key={x}>{x}</li>)}</ul><p className="mt-2"><b>Үлкендерге қосымша:</b> {d.home.extra}</p></section></div>}</li>
}
