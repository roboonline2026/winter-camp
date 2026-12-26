import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react'
import { dimsFor } from './looks'
import { createGame, type Game, usedKeys } from './runtime'
import { Stage } from './Stage'
import { tone } from './tones'
import { type Assets, type GameDoc, TICK } from './types'

// Бұл файл жүктелетін HTML ойынға да кіреді: стильдер осында, дүкендерге тәуелділік жоқ.
const btn: CSSProperties = { font: 'inherit', fontWeight: 800, fontSize: 18, border: 0, borderRadius: 16, padding: '12px 26px', minHeight: 50, background: '#FFC93C', color: '#10205C', cursor: 'pointer', boxShadow: '0 4px 0 #d99f12' }
const pad: CSSProperties = { font: 'inherit', fontWeight: 900, fontSize: 24, border: 0, borderRadius: 18, minWidth: 64, height: 58, padding: '0 14px', background: '#1F41BC', color: '#fff', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none' }
const sign: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Бос орын' }
const names: Record<string, string> = { ArrowLeft: 'Солға', ArrowRight: 'Оңға', ArrowUp: 'Жоғары', ArrowDown: 'Төмен', Space: 'Бос орын пернесі' }

export interface PlayerProps {
  doc: GameDoc; assets: Assets; volume?: number; axes?: boolean
  /** Мәзірсіз бірден бастау (редактордағы сынақ) */
  direct?: boolean
  onEnd?: (r: 'win' | 'lose', g: Game) => void
  onStart?: () => void
  /** Қай скрипттер істеп тұрғаны өзгергенде */
  onActive?: (scripts: string[]) => void
  fill?: boolean
}
export function Player({ doc, assets, volume = 0.8, axes, direct, onEnd, onStart, onActive, fill }: PlayerProps) {
  const [round, setRound] = useState(0), [menu, setMenu] = useState(doc.menu && !direct), [, paint] = useState(0)
  const dims = useMemo(() => dimsFor(assets), [assets]), game = useRef<Game | null>(null), keys = useRef(new Set<string>()), clicks = useRef<string[]>([])
  const cb = useRef({ onEnd, onStart, onActive, volume }); cb.current = { onEnd, onStart, onActive, volume }
  const need = useMemo(() => usedKeys(doc), [doc])
  useEffect(() => {
    if (menu) { game.current = null; paint((n) => n + 1); return }
    const g = createGame(doc, dims); game.current = g; keys.current.clear(); clicks.current = []; cb.current.onStart?.()
    let raf = 0, last = performance.now(), acc = 0, sig = ''
    const loop = (now: number) => {
      acc += Math.min(0.2, (now - last) / 1000); last = now
      let moved = false
      while (acc >= TICK && g.status === 'play') { acc -= TICK; moved = true; g.step({ keys: keys.current, clicks: clicks.current.splice(0) }); for (const s of new Set(g.sounds)) tone(s, cb.current.volume) }
      if (moved) paint((n) => n + 1)
      const ids = Object.keys(g.active), next = ids.join()
      if (next !== sig) { sig = next; cb.current.onActive?.(ids) }
      if (g.status !== 'play') { tone(g.status === 'win' ? 'win' : 'sad', cb.current.volume); cb.current.onActive?.([]); cb.current.onEnd?.(g.status, g); paint((n) => n + 1); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); cb.current.onActive?.([]) }
  }, [doc, dims, menu, round])
  useEffect(() => {
    const code = (e: KeyboardEvent) => (e.code === 'Space' ? 'Space' : e.key)
    const typing = (e: KeyboardEvent) => /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement)?.tagName ?? '')
    const down = (e: KeyboardEvent) => { if (typing(e) || !need.includes(code(e)) || !game.current || game.current.status !== 'play') return; e.preventDefault(); keys.current.add(code(e)) }
    const up = (e: KeyboardEvent) => keys.current.delete(code(e)), blur = () => keys.current.clear()
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', blur)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', blur) }
  }, [need])
  const g = game.current, over = g && g.status !== 'play'
  const hold = (k: string) => ({ onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); keys.current.add(k) }, onPointerUp: () => keys.current.delete(k), onPointerCancel: () => keys.current.delete(k), onContextMenu: (e: React.MouseEvent) => e.preventDefault() })
  const cover: CSSProperties = { position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', padding: 16, background: 'rgba(16,32,92,.82)', color: '#fff', overflow: 'auto' }
  return <div style={{ width: '100%', ...(fill ? { maxWidth: 'min(100%, calc((100dvh - 190px) * 1.333))', margin: '0 auto' } : {}) }} data-testid="player" data-status={menu ? 'menu' : g?.status ?? 'load'}>
    <div style={{ position: 'relative', aspectRatio: '4 / 3', borderRadius: 20, overflow: 'hidden', background: '#BFDCFF' }}>
      <Stage doc={doc} game={g} assets={assets} axes={axes} onDown={(id) => { if (id) clicks.current.push(id) }} />
      {menu && <div style={cover}><div><h2 style={{ fontSize: 'clamp(24px, 5vw, 42px)', margin: 0, lineHeight: 1.1 }}>{doc.title || 'Менің ойыным'}</h2>{doc.intro && <p style={{ margin: '12px auto', maxWidth: 420, fontSize: 17, fontWeight: 650 }}>{doc.intro}</p>}<button style={{ ...btn, marginTop: 10 }} data-testid="play-start" onClick={() => setMenu(false)}>Бастау</button></div></div>}
      {over && <div style={cover}><div><h2 style={{ fontSize: 'clamp(24px, 5vw, 40px)', margin: 0, lineHeight: 1.1 }}>{g.status === 'win' ? doc.winText || 'Жеңіс!' : doc.loseText || 'Ойын бітті'}</h2><div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}><button style={btn} data-testid="play-again" onClick={() => setRound(round + 1)}>Қайта ойнау</button>{doc.menu && !direct && <button style={{ ...btn, background: '#fff', boxShadow: '0 4px 0 #b9c7e8' }} onClick={() => setMenu(true)}>Мәзір</button>}</div></div></div>}
    </div>
    {need.length > 0 && !menu && <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 }} role="group" aria-label="Басқару батырмалары">{need.map((k) => <button key={k} style={{ ...pad, fontSize: k === 'Space' ? 16 : 24 }} aria-label={names[k]} data-pad={k} {...hold(k)}>{sign[k]}</button>)}</div>}
  </div>
}
