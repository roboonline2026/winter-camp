import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Maximize2, Mic, Minimize2, MonitorUp, Video } from 'lucide-react'
import { fresh } from '@/app/build'
import type { ZoomPass } from '@/app/cloud'

export type Ask = () => Promise<{ status: number; pass?: ZoomPass }>
const early = 'Мұғалім эфирді әлі бастаған жоқ. Сәлден кейін қайта басып көр.', fail = 'Эфирге қосылу мүмкін болмады. Интернетті тексеріп, қайта көр.'
const why: Record<number, string> = { 404: early, 409: 'Бұл күн әлі ашылмаған.', 503: 'Видео қызметі әлі қосылмаған.' }
/** Zoom қателері: 3707 – кездесу табылмады, 3008 – кездесу басталмаған, 3004 – кіру коды қате */
const zoomWhy: Record<number, string> = { 3707: early, 3008: early, 3004: 'Zoom кіру коды қате. Мұғалімге айт.' }

const key = 'flex min-h-11 flex-1 items-center justify-center gap-2 px-1 font-bold leading-tight'
interface Crop { box: number; frame: CSSProperties }
/** Бөлісілген экран Zoom терезесінің қай жерінде тұрғанын өлшеп, терезені тек сол экран көрінетіндей орналастырады. Қатысушылар жолағы мен төменгі батырмалар шеттен тыс қалады.
 *  Zoom терезесі BARS пиксельге биігірек ашылады, сондықтан жолақтар экранның орнын алмайды. Экран табылмаса, null: Zoom толық көрінеді */
const BARS = 280
function crop(frame: HTMLIFrameElement, w: number, h: number | null): Crop | null {
  const r = frame.contentDocument?.querySelector('.sharee-container__canvas')?.getBoundingClientRect()
  if (!r || r.width < 80 || r.height < 60) return null
  const a = r.width / r.height
  if (a < 0.4 || a > 4) return null
  const box = h ?? Math.min(w / a, innerHeight * 0.6), sw = Math.min(w, box * a), sh = sw / a, k = Math.min(2, sw / r.width)
  return { box: Math.round(box), frame: { position: 'absolute', width: Math.round(sw), height: Math.round(sh + BARS), left: Math.round((w - r.width * k) / 2 - r.left * k), top: Math.round((box - r.height * k) / 2 - r.top * k), transform: `scale(${k.toFixed(3)})`, transformOrigin: '0 0', clipPath: `inset(${Math.max(0, r.top)}px ${Math.max(0, frame.clientWidth - r.right)}px ${Math.max(0, frame.clientHeight - r.bottom)}px ${Math.max(0, r.left)}px)` } }
}
/** Баланың эфирі. Шағын күйде бұрышта тұрады, біреу экран бөліссе, сабақтың жанында үлкейеді (wide), сабақ ашық қалады. Толық экранды бала өзі қосады. Бір iframe қалады, сондықтан байланыс үзілмейді */
export function Air({ ask, onLive, wide, onWide, tall }: { ask: Ask; onLive: (on: boolean) => void; wide: boolean; onWide: (on: boolean) => void; /** бағанды толық алады */ tall: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null), dead = useRef(false), [wait, setWait] = useState(false), [pass, setPass] = useState<ZoomPass | null>(null), [big, setBig] = useState(false), [share, setShare] = useState(false), [bars, setBars] = useState(false), [cut, setCut] = useState<Crop | null>(null), box = useRef<HTMLDivElement>(null), fill = big || (wide && tall && innerWidth >= 1024), [note, setNote] = useState('')
  useEffect(() => { dead.current = false; return () => { dead.current = true } }, [])
  useEffect(() => {
    if (!pass) return
    const stop = (text = '') => { setPass(null); setBig(false); setShare(false); setBars(false); setNote(text); onLive(false); onWide(false) }
    const f = (e: MessageEvent) => {
      const w = frame.current?.contentWindow
      if (!w || e.origin !== location.origin || e.source !== w || !e.data?.zoom) return
      const { zoom, info } = e.data as { zoom: string; info?: { code?: number; on?: boolean } }
      if (zoom === 'ready') w.postMessage({ zoomJoin: pass }, location.origin)
      if (zoom === 'share') { setShare(!!info?.on); setBars(false); onWide(!!info?.on); if (!info?.on) setBig(false) }
      if (zoom === 'left') stop()
      if (zoom === 'error') stop(zoomWhy[Number(info?.code)] ?? fail)
    }
    addEventListener('message', f); return () => removeEventListener('message', f)
  }, [pass]) // eslint-disable-line
  // Терезе өлшемі, бөлісілген экранның пішіні эфир кезінде өзгереді, сондықтан орны қайта өлшеніп тұрады
  useEffect(() => {
    if (!share || bars) return setCut(null)
    const f = () => { const b = box.current, x = frame.current; if (!b || !x) return; let c: Crop | null = null; try { c = crop(x, b.clientWidth, fill ? b.clientHeight : null) } catch { /* Zoom беті ауысып жатыр */ } setCut((o) => (JSON.stringify(o) === JSON.stringify(c) ? o : c)) }
    f(); const t = setInterval(f, 300); return () => clearInterval(t)
  }, [share, bars, fill, big])
  const join = async () => {
    setWait(true); setNote('')
    const r = await ask().catch(() => ({ status: 0, pass: undefined }))
    if (dead.current) return
    setWait(false)
    if (!r.pass) return setNote(why[r.status] ?? fail)
    setPass(r.pass); onLive(true)
  }
  return <section aria-label="Эфир" data-testid="air" data-big={big} data-wide={wide} className={`flex flex-col overflow-hidden bg-navy text-white ${big ? 'fixed inset-0 z-40' : `relative rounded-card ${wide && tall ? 'lg:h-full' : ''}`}`}>
    {pass ? <><div ref={box} style={cut && !fill ? { height: cut.box } : undefined} className={`relative w-full overflow-hidden ${big ? 'min-h-0 flex-1' : wide ? `${cut ? '' : 'aspect-[16/11]'} ${tall ? 'lg:!aspect-auto lg:!h-auto lg:min-h-0 lg:flex-1' : ''}` : cut ? '' : 'aspect-[4/3]'}`}><iframe ref={frame} src={fresh('zoom/index.html')} title="Эфир" allow="camera; microphone; display-capture; fullscreen; autoplay" style={cut?.frame ?? { position: 'absolute', inset: 0, width: '100%', height: '100%' }} className="max-w-none border-0" /></div>
      <div className="flex shrink-0 text-[15px]">{big ? <button className={`${key} bg-lamp !font-extrabold text-navy`} onClick={() => setBig(false)} data-testid="air-size"><ArrowLeft size={20} />Сабаққа оралу</button>
        : <><button className={`${key} hover:bg-white/10 max-lg:hidden`} onClick={() => onWide(!wide)} data-testid="air-wide">{wide ? <Minimize2 size={18} /> : <Maximize2 size={18} />}{wide ? 'Кішірейту' : 'Үлкейту'}</button><button className={`${key} hover:bg-white/10`} onClick={() => setBig(true)} data-testid="air-size"><Maximize2 size={18} />Толық экран</button></>}
        {share && <button className={`${key} hover:bg-white/10`} onClick={() => setBars(!bars)} data-testid="air-bars">{bars ? <MonitorUp size={18} /> : <Mic size={18} />}{bars ? 'Тек экран' : 'Микрофон, чат'}</button>}</div></>
      : <div className="grid justify-items-center gap-3 px-4 py-7 text-center"><Video size={34} /><button className="btn btn-lamp" disabled={wait} onClick={() => void join()} data-testid="air-join">Эфирге қосылу</button>{note && <p role="alert" className="font-bold">{note}</p>}</div>}</section>
}
