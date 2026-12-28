import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Maximize2, Minimize2, Video } from 'lucide-react'
import type { ZoomPass } from '@/app/cloud'

export type Ask = () => Promise<{ status: number; pass?: ZoomPass }>
const early = 'Мұғалім эфирді әлі бастаған жоқ. Сәлден кейін қайта басып көр.', fail = 'Эфирге қосылу мүмкін болмады. Интернетті тексеріп, қайта көр.'
const why: Record<number, string> = { 404: early, 409: 'Бұл күн әлі ашылмаған.', 503: 'Видео қызметі әлі қосылмаған.' }
/** Zoom қателері: 3707 – кездесу табылмады, 3008 – кездесу басталмаған, 3004 – кіру коды қате */
const zoomWhy: Record<number, string> = { 3707: early, 3008: early, 3004: 'Zoom кіру коды қате. Мұғалімге айт.' }

/** Баланың эфирі. Шағын күйде бұрышта тұрады, біреу экран бөліссе, сабақтың жанында үлкейеді (wide), сабақ ашық қалады. Толық экранды бала өзі қосады. Бір iframe қалады, сондықтан байланыс үзілмейді */
export function Air({ ask, onLive, wide, onWide, tall }: { ask: Ask; onLive: (on: boolean) => void; wide: boolean; onWide: (on: boolean) => void; /** бағанды толық алады */ tall: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null), dead = useRef(false), [wait, setWait] = useState(false), [pass, setPass] = useState<ZoomPass | null>(null), [big, setBig] = useState(false), [note, setNote] = useState('')
  useEffect(() => { dead.current = false; return () => { dead.current = true } }, [])
  useEffect(() => {
    if (!pass) return
    const stop = (text = '') => { setPass(null); setBig(false); setNote(text); onLive(false); onWide(false) }
    const f = (e: MessageEvent) => {
      const w = frame.current?.contentWindow
      if (!w || e.origin !== location.origin || e.source !== w || !e.data?.zoom) return
      const { zoom, info } = e.data as { zoom: string; info?: { code?: number; on?: boolean } }
      if (zoom === 'ready') w.postMessage({ zoomJoin: pass }, location.origin)
      if (zoom === 'share') { onWide(!!info?.on); if (!info?.on) setBig(false) }
      if (zoom === 'left') stop()
      if (zoom === 'error') stop(zoomWhy[Number(info?.code)] ?? fail)
    }
    addEventListener('message', f); return () => removeEventListener('message', f)
  }, [pass]) // eslint-disable-line
  const join = async () => {
    setWait(true); setNote('')
    const r = await ask().catch(() => ({ status: 0, pass: undefined }))
    if (dead.current) return
    setWait(false)
    if (!r.pass) return setNote(why[r.status] ?? fail)
    setPass(r.pass); onLive(true)
  }
  return <section aria-label="Эфир" data-testid="air" data-big={big} data-wide={wide} className={`flex flex-col overflow-hidden bg-navy text-white ${big ? 'fixed inset-0 z-40' : `relative rounded-card ${wide && tall ? 'lg:h-full' : ''}`}`}>
    {pass ? <><iframe ref={frame} src={`${import.meta.env.BASE_URL}zoom/index.html`} title="Эфир" allow="camera; microphone; display-capture; fullscreen; autoplay" className={`w-full border-0 ${big ? 'min-h-0 flex-1' : wide ? `aspect-[16/11] ${tall ? 'lg:aspect-auto lg:min-h-0 lg:flex-1' : ''}` : 'aspect-[4/3]'}`} />
      {big ? <button className="flex min-h-12 shrink-0 items-center justify-center gap-2 bg-lamp font-extrabold text-navy" onClick={() => setBig(false)} data-testid="air-size"><ArrowLeft size={20} />Сабаққа оралу</button>
        : <div className="flex shrink-0"><button className="flex min-h-11 flex-1 items-center justify-center gap-2 font-bold hover:bg-white/10 max-lg:hidden" onClick={() => onWide(!wide)} data-testid="air-wide">{wide ? <Minimize2 size={18} /> : <Maximize2 size={18} />}{wide ? 'Кішірейту' : 'Үлкейту'}</button><button className="flex min-h-11 flex-1 items-center justify-center gap-2 font-bold hover:bg-white/10" onClick={() => setBig(true)} data-testid="air-size"><Maximize2 size={18} />Толық экран</button></div>}</>
      : <div className="grid justify-items-center gap-3 px-4 py-7 text-center"><Video size={34} /><button className="btn btn-lamp" disabled={wait} onClick={() => void join()} data-testid="air-join">Эфирге қосылу</button>{note && <p role="alert" className="font-bold">{note}</p>}</div>}</section>
}
