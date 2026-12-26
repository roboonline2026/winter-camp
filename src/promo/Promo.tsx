import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { wholeTemplate } from '@/content/art'
import { makeSprite, type Sprite } from '@/engine/drawing/raster'
import { type Shot, Visual } from './visuals'

/** Телефонды қолға ұстап, камераға көрсететін экрандар: мәтін де, батырма да жоқ, көрініс тоқтамай қайталана береді */
const shows: Record<string, { sec: number; shot: Shot; day?: string }[]> = {
  1: [{ sec: 60, shot: { v: 'game', seed: 7 } }],
  2: [{ sec: 9, shot: { v: 'draw' } }, { sec: 14, shot: { v: 'game', seed: 5 } }],
  3: [{ sec: 12, shot: { v: 'lab', act: 'open' } }, { sec: 5.5, shot: { v: 'lab', act: 'wire' } }, { sec: 6, shot: { v: 'lab', act: 'traffic' } }, { sec: 6, shot: { v: 'lab', act: 'street' } }, { sec: 6, shot: { v: 'lab', act: 'parking' } }],
  4: [{ sec: 5, shot: { v: 'draw' }, day: '1' }, { sec: 5, shot: { v: 'world' }, day: '2' }, { sec: 5, shot: { v: 'blocks' }, day: '3' }, { sec: 6, shot: { v: 'game', seed: 11 }, day: '4' }, { sec: 6, shot: { v: 'lab', act: 'open' }, day: '5' }],
}
export default function Promo() {
  const q = useParams(), show = shows[(import.meta.env.VITE_PROMO as string | undefined) ?? q.id ?? '1'] ?? shows[1], total = show.reduce((s, x) => s + x.sec, 0)
  const [pic, setPic] = useState<Sprite | null>(null), [t, setT] = useState(0), from = useRef(0), root = useRef<HTMLDivElement>(null)
  useEffect(() => { void makeSprite(wholeTemplate('fox'), 900).then(setPic) }, [])
  useEffect(() => { if (!pic) return; from.current = performance.now(); let f = 0; const tick = () => { setT((performance.now() - from.current) / 1000); f = requestAnimationFrame(tick) }; tick(); return () => cancelAnimationFrame(f) }, [pic])
  // Қолда ұстап тұрғанда экран өшіп қалмасын
  useEffect(() => { const on = () => { if (document.visibilityState === 'visible') void navigator.wakeLock?.request('screen').catch(() => {}) }; on(); document.addEventListener('visibilitychange', on); document.addEventListener('pointerup', on); return () => { document.removeEventListener('visibilitychange', on); document.removeEventListener('pointerup', on) } }, [])
  const full = () => { if (!document.fullscreenElement) void root.current?.requestFullscreen?.().catch(() => {}) }
  const run = Math.floor(t / total); let at = t % total, i = 0
  while (i < show.length - 1 && at >= show[i].sec) at -= show[i++].sec
  const next = { run: i + 1 < show.length ? run : run + 1, i: (i + 1) % show.length }
  // Келесі көрініс алдын ала дайындалып тұрады: ауысқанда бос кадр шықпайды
  return <div ref={root} data-scene={i} data-t={at.toFixed(1)} onClick={full} onDoubleClick={() => { from.current = performance.now() }} onContextMenu={(e) => e.preventDefault()} className="fixed inset-0 select-none overflow-hidden bg-navy text-navy" style={{ containerType: 'size', touchAction: 'none' }}>
    {pic && [{ run, i }, next].map((n) => { const s = show[n.i], now = n.run === run && n.i === i; return <div key={`${n.run}-${n.i}`} className="absolute inset-0" aria-hidden={!now} style={now ? undefined : { visibility: 'hidden' }}><Visual shot={s.shot} t={now ? at : 0} sec={s.sec} pic={pic} />
      {s.day && <b className="absolute left-1/2 top-[max(6cqh,env(safe-area-inset-top))] -translate-x-1/2 whitespace-nowrap rounded-full bg-lamp px-[7cqw] py-[1.4cqw] text-[12cqw] font-black leading-tight">{s.day}-күн</b>}</div> })}</div>
}
