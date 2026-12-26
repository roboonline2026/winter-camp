import { Captions, Gauge, Pause, Play, RotateCcw } from 'lucide-react'
import type { Narration } from '@/engine/narration'
import { useApp } from '@/app/store'
import { Spark } from './ui'

const speeds = [0.8, 1, 1.25, 1.5]
/** Диктор жолағы: субтитр, кідірту, қайталау, жылдамдық */
export function Narrator({ n, children, compact }: { n: Narration; children?: React.ReactNode; compact?: boolean }) {
  const { settings, setSettings } = useApp()
  const next = () => setSettings({ speed: speeds[(speeds.indexOf(settings.speed) + 1) % speeds.length] ?? 1 })
  return <div className="flex min-w-0 items-center gap-2 sm:gap-3">
    <Spark className={`${compact ? 'w-12' : 'w-12 sm:w-16'} shrink-0`} talking={n.playing} mood={n.ended ? 'happy' : 'calm'} />
    <div className="min-w-0 flex-1">
      {settings.subtitles ? <p className={`font-bold ${compact ? 'text-[15px]' : 'min-h-[3em] text-base sm:text-lg'} content-center leading-snug`} aria-live="off">{n.sentences.map((s, i) => compact ? <span key={i} className={i === n.seg && n.playing ? '' : 'text-mute'}>{s} </span> : i === n.seg && <span key={i}>{s}</span>)}</p> : <p className="text-mute">Субтитр өшірулі</p>}
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#dbe5f9]" aria-hidden><div className="h-full rounded-full bg-gem" style={{ width: `${(n.t / Math.max(0.1, n.total)) * 100}%` }} /></div>
    </div>
    <div className="flex shrink-0">
      <button className="icon-btn" onClick={n.ended ? n.replay : n.playing ? n.pause : n.play} aria-label={n.playing ? 'Кідірту' : 'Жалғастыру'} title={n.playing ? 'Кідірту' : 'Жалғастыру'}>{n.playing ? <Pause /> : <Play />}</button>
      <button className="icon-btn" onClick={n.replay} aria-label="Түсіндірмені қайталау" title="Түсіндірмені қайталау"><RotateCcw size={22} /></button>
      {!compact && <><button className="icon-btn hidden px-2 text-sm font-extrabold sm:flex sm:items-center sm:gap-1" onClick={next} aria-label={`Жылдамдық ${settings.speed}`} title="Жылдамдық"><Gauge size={20} />{settings.speed}×</button>
        <button className={`icon-btn hidden sm:grid ${settings.subtitles ? 'bg-ice' : ''}`} aria-pressed={settings.subtitles} onClick={() => setSettings({ subtitles: !settings.subtitles })} aria-label="Субтитр" title="Субтитр"><Captions size={22} /></button></>}
      {children}
    </div>
  </div>
}
