import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import d1 from '@/content/narration/day-1.json'
import d2 from '@/content/narration/day-2.json'
import d3 from '@/content/narration/day-3.json'
import d4 from '@/content/narration/day-4.json'
import d5 from '@/content/narration/day-5.json'
import { useApp } from '@/app/store'
import { lang, spoken as ruText } from '@/i18n'
import { cuesFor, split } from './split'

export const narration = { ...d1, ...d2, ...d3, ...d4, ...d5 } as Record<string, string>
export const say = (id: string) => (lang === 'ru' && ruText[id]) || narration[id] || ''

interface Entry { file: string; duration: number; cues?: number[] }
type Manifest = Record<string, Entry>
let manifest: Promise<Manifest> | null = null
/** Жазба жоқ болса – бос объект. Сабақ сонда да субтитрмен толық жүреді. */
const loadManifest = () => (manifest ??= lang === 'ru' ? Promise.resolve<Manifest>({}) : fetch(`${import.meta.env.BASE_URL}audio/kk/manifest.json`).then((r) => (r.ok ? r.json() as Promise<Manifest> : ({} as Manifest))).catch(() => ({} as Manifest)))

const ownVoice = () => typeof speechSynthesis === 'undefined' ? undefined : speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang))
export const hasBrowserVoice = () => !!ownVoice()
export interface Narration {
  t: number; total: number; seg: number; segP: number; sentences: string[]
  playing: boolean; ended: boolean; mode: 'audio' | 'speech' | 'text'
  play: () => void; pause: () => void; replay: () => void; finish: () => void
}

/**
 * Диктордың бірыңғай сағаты. Кезегі: 1) дайын mp3, 2) браузердің сол тілдегі дауысы, 3) тек субтитр.
 * Анимациялар `t`, `seg`, `segP` мәндеріне байланады, сондықтан кідірту мен жылдамдық бәріне бірдей әсер етеді.
 */
export function useNarration(id: string, auto = true): Narration {
  const { speed, volume, narration: voiceOn } = useApp((s) => s.settings)
  const text = say(id)
  const sentences = useMemo(() => split(text), [text])
  const [timing, setTiming] = useState(() => cuesFor(sentences))
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState<Narration['mode']>('text')
  const [ready, setReady] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  const clock = useRef(0)
  const spoken = useRef(-1)

  useEffect(() => {
    let alive = true
    setReady(false); setT(0); clock.current = 0; spoken.current = -1; setTiming(cuesFor(sentences))
    loadManifest().then((m) => {
      if (!alive) return
      const e = m[id]
      if (voiceOn && e?.file) {
        const a = new Audio(e.file)
        a.preload = 'auto'; audio.current = a; setMode('audio')
        setTiming(e.cues?.length === sentences.length ? { cues: e.cues, total: e.duration } : cuesFor(sentences, e.duration))
        a.onerror = () => { if (alive) { audio.current = null; setMode('text'); setTiming(cuesFor(sentences)) } }
      } else setMode(voiceOn && ownVoice() ? 'speech' : 'text')
      setReady(true); setPlaying(auto)
    })
    return () => { alive = false; audio.current?.pause(); audio.current = null; if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() }
  }, [id, voiceOn, sentences, auto])

  const { cues, total } = timing
  const ended = ready && t >= total
  let seg = 0
  while (seg < cues.length - 1 && t >= cues[seg + 1]) seg++
  const segEnd = cues[seg + 1] ?? total
  const segP = Math.max(0, Math.min(1, (t - (cues[seg] ?? 0)) / Math.max(0.01, segEnd - (cues[seg] ?? 0))))

  useEffect(() => {
    if (!playing || !ready) return
    const a = audio.current
    if (a) { a.playbackRate = speed; a.volume = volume; a.play().catch(() => setPlaying(false)) }
    let raf = 0, last = performance.now()
    const loop = (n: number) => {
      const dt = Math.min(0.25, (n - last) / 1000); last = n
      clock.current = a ? (a.ended ? total : a.currentTime) : clock.current + dt * speed
      const v = Math.min(total, clock.current)
      setT(v)
      if (v >= total) { setPlaying(false); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); a?.pause() }
  }, [playing, ready, speed, volume, total])

  // Браузер дауысы: әр сөйлем өз уақытында айтылады
  useEffect(() => {
    if (mode !== 'speech' || !playing || spoken.current === seg) return
    const v = ownVoice(); if (!v) return
    spoken.current = seg
    const u = new SpeechSynthesisUtterance(sentences[seg]); u.voice = v; u.lang = v.lang; u.rate = speed; u.volume = volume
    speechSynthesis.speak(u)
  }, [mode, playing, seg, sentences, speed, volume])

  const seek = useCallback((v: number) => { clock.current = v; setT(v); if (audio.current) audio.current.currentTime = v }, [])
  const stopSpeech = () => { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() }
  return {
    t, total, seg, segP, sentences, playing, ended, mode,
    play: useCallback(() => setPlaying(true), []),
    pause: useCallback(() => { setPlaying(false); stopSpeech() }, []),
    replay: useCallback(() => { stopSpeech(); spoken.current = -1; seek(0); setPlaying(true) }, [seek]),
    finish: useCallback(() => { stopSpeech(); seek(total); setPlaying(false) }, [seek, total]),
  }
}
