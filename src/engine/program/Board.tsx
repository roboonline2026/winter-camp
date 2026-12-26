import { memo, useEffect, useState } from 'react'
import type { Chapter } from '@/content/levels'
import type { Dir, Frame, Hero, World } from './types'
import { startHero } from './world'
import { useHero } from '@/app/store'

type Theme = Chapter['scene']
const C = 100
const themes: Record<Theme, { path: string; alt: string; edge: string; deep: string }> = {
  field: { path: '#FFFFFF', alt: '#F1F6FF', edge: '#C7D9F8', deep: '#A9C8F5' }, forest: { path: '#FFFFFF', alt: '#F0F6FF', edge: '#BBD3EE', deep: '#8DB6DE' }, ice: { path: '#E3F4FF', alt: '#D3ECFD', edge: '#9ACBEB', deep: '#4E8FCB' },
  bridge: { path: '#E0B27C', alt: '#D6A46C', edge: '#A87443', deep: '#3F7FC4' }, lab: { path: '#F2F4FF', alt: '#E4E9FD', edge: '#B4BFEA', deep: '#8493D0' }, palace: { path: '#EEE6FF', alt: '#E2D7FB', edge: '#B7A3E6', deep: '#5B4AA8' }, peak: { path: '#FFFFFF', alt: '#EBF1FF', edge: '#A9BDEB', deep: '#4964B4' },
}
const Tree = ({ v }: { v: number }) => <g transform={v % 2 ? 'translate(100 0) scale(-1 1)' : ''}><ellipse cx="50" cy="88" rx="31" ry="7" fill="#10205C" opacity=".16" /><rect x="44" y="72" width="12" height="16" fill="#7A5230" /><path d="M50 40L84 78H16Z" fill="#14784F" /><path d="M50 24L77 56H23Z" fill="#1F9D6B" /><path d="M50 7L70 34H30Z" fill="#37B983" /><path d="M50 7L62 23q-6 4-12 0t-12 0zM33 45q8 5 16 1t18 0l-8-10H41z" fill="#fff" opacity=".9" /></g>
const Rock = ({ v }: { v: number }) => <g transform={v % 2 ? 'translate(100 0) scale(-1 1)' : ''}><ellipse cx="50" cy="83" rx="38" ry="8" fill="#10205C" opacity=".16" /><path d="M14 80L22 48 44 28 70 34 87 60 86 80Z" fill="#7C8DB8" /><path d="M44 28L70 34 87 60 86 80H58L52 52Z" fill="#5E6F9C" /><path d="M22 48L44 28 70 34 78 46q-12-4-20 3t-18-1-18 0z" fill="#fff" /></g>
const Water = ({ v }: { v: number }) => <g stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".4" fill="none">{v % 3 === 0 && <path d="M22 40q9-8 18 0t18 0" />}{v % 4 === 1 && <path d="M46 68q8-7 16 0t16 0" />}</g>
export const Crystal = () => <g><ellipse cx="50" cy="86" rx="16" ry="4" fill="#10205C" opacity=".2" /><g className="bob"><path d="M50 14L74 42 50 82 26 42Z" fill="#39C6F4" /><path d="M50 14L74 42H50Z" fill="#8FE6FF" /><path d="M50 14L26 42H50Z" fill="#C9F5FF" /><path d="M50 82L74 42H50Z" fill="#1D9FD8" /></g></g>
export const Flag = ({ ring }: { ring?: boolean }) => <g><ellipse cx="50" cy="82" rx="30" ry="9" fill={ring ? '#FFC93C' : '#10205C'} opacity={ring ? 0.8 : 0.16} /><rect x="34" y="14" width="7" height="68" rx="3" fill="#10205C" /><path d="M41 17q18-9 38 2-8 11 0 23-20-9-38 0z" fill="#E8483F" /><path d="M41 17q18-9 38 2l-4 7q-17-9-34-1z" fill="#F4776F" /></g>
export const Arrow = ({ dir }: { dir: number }) => <g style={{ transform: `rotate(${dir * 90}deg)`, transformOrigin: '50px 50px', transition: 'transform var(--step,.35s) ease' }}><circle cx="50" cy="50" r="43" fill="none" stroke="#1F41BC" strokeWidth="4" opacity=".35" /><path d="M50-6L68 19Q50 9 32 19Z" fill="#1F41BC" stroke="#fff" strokeWidth="4" strokeLinejoin="round" /></g>
export function Tile({ c, v }: { c: string; v: number }) {
  if (c === 'T') return <Tree v={v} />; if (c === 'O') return <Rock v={v} />; if (c === 'W') return <Water v={v} />; if (c === '*') return <Crystal />; if (c === 'F' || c === 'X') return <Flag ring={c === 'X'} />
  return null
}
export interface BoardProps { world: World; hero: Hero; theme?: Theme; stepMs?: number; crash?: { x: number; y: number } | null; marks?: { x: number; y: number }[]; ghost?: Hero[]; trail?: { x: number; y: number }[]; sprite?: string; robot?: boolean; happy?: boolean; turns?: number; className?: string; dots?: boolean }
export const Board = memo(function Board({ world: w, hero, theme = 'field', stepMs = 350, crash, marks, ghost, trail, sprite, happy, turns, className, dots }: BoardProps) {
  const th = themes[theme], mine = useHero((s) => s.hero.sprite?.url), img = sprite ?? mine
  const [g, setG] = useState(0)
  useEffect(() => { if (!ghost?.length) return; setG(0); const t = setInterval(() => setG((k) => (k >= ghost.length + 1 ? 0 : k + 1)), 480); return () => clearInterval(t) }, [ghost])
  const gh = ghost?.[Math.min(g, ghost.length - 1)]
  const names = ['жоғары', 'оңға', 'төмен', 'солға']
  return <svg viewBox={`-10 -14 ${w.w * C + 20} ${w.h * C + 26}`} className={className} style={{ ['--step' as string]: `${stepMs}ms` }} role="img" aria-label={`Карта ${w.w}×${w.h}. Кейіпкер ${hero.x + 1}-баған, ${hero.y + 1}-қатарда, ${names[hero.dir]} қарап тұр.`}>
    <rect x="-8" y="-6" width={w.w * C + 16} height={w.h * C + 16} rx="26" fill={th.edge} /><rect width={w.w * C} height={w.h * C} rx="20" fill={th.deep} />
    {w.cells.flatMap((r, y) => r.map((c, x) => c !== 'W' && <g key={`b${x},${y}`} transform={`translate(${x * C} ${y * C})`}>{c === 'T' || c === 'O' ? <rect x="1" y="1" width="98" height="98" rx="15" fill={theme === 'bridge' || theme === 'ice' ? th.edge : '#D9E7FC'} /> : <><rect x="2" y="6" width="96" height="93" rx="15" fill={th.edge} /><rect x="2" y="2" width="96" height="91" rx="15" fill={(x + y) % 2 ? th.alt : th.path} />{theme === 'bridge' && <path d="M8 32h84M8 62h84" stroke={th.edge} strokeWidth="3" opacity=".6" />}{dots && '.S*FX'.includes(c) && <circle cx="50" cy="48" r="6" fill={th.edge} />}</>}</g>))}
    {trail?.map((p, i) => <circle key={i} cx={p.x * C + 50} cy={p.y * C + 50} r="11" fill="#1F41BC" opacity=".22" />)}
    {marks?.map((m) => <rect key={`${m.x},${m.y}`} x={m.x * C + 5} y={m.y * C + 5} width="90" height="88" rx="16" fill="#FFC93C" fillOpacity=".35" stroke="#FFB300" strokeWidth="7"><animate attributeName="opacity" values="1;.35;1" dur="1.3s" repeatCount="indefinite" /></rect>)}
    {w.cells.flatMap((r, y) => r.map((c, x) => { const i = w.crystals.findIndex((k) => k.x === x && k.y === y); return <g key={`i${x},${y}`} transform={`translate(${x * C} ${y * C})`} style={{ opacity: i >= 0 && hero.mask & (1 << i) ? 0 : 1, transition: 'opacity .3s' }}><Tile c={c} v={x * 3 + y * 5} /></g> }))}
    {gh && <g style={{ transform: `translate(${gh.x * C}px, ${gh.y * C}px)`, transition: 'transform .4s', opacity: 0.55 }}><Arrow dir={gh.dir} />{img && <image href={img} x="14" y="8" width="72" height="80" preserveAspectRatio="xMidYMax meet" />}</g>}
    <g style={{ transform: `translate(${hero.x * C}px, ${hero.y * C}px)`, transition: 'transform var(--step) cubic-bezier(.45,.05,.4,1)' }} data-testid="hero" data-x={hero.x} data-y={hero.y} data-dir={hero.dir}>
      <Arrow dir={turns ?? hero.dir} /><ellipse cx="50" cy="83" rx="25" ry="7" fill="#10205C" opacity=".2" />
      <g key={crash ? `c${crash.x}${crash.y}` : 'n'} className={happy ? 'bob' : ''}>{img ? <image href={img} x="10" y="2" width="80" height="84" preserveAspectRatio="xMidYMax meet" /> : <g transform="translate(22 14)"><rect width="56" height="66" rx="14" fill="#9DB4DE" stroke="#10205C" strokeWidth="5" /><circle cx="18" cy="26" r="6" fill="#10205C" /><circle cx="38" cy="26" r="6" fill="#10205C" /><rect x="16" y="42" width="24" height="5" rx="2.5" fill="#10205C" /></g>}
        {crash && <animateTransform attributeName="transform" type="translate" values="0 0;-9 0;8 0;-5 0;0 0" dur=".4s" />}</g></g>
    {crash && <g transform={`translate(${Math.max(0, Math.min(w.w - 1, crash.x)) * C + 50} ${Math.max(0, Math.min(w.h - 1, crash.y)) * C + 40})`} stroke="#fff" strokeWidth="4"><path d="M0-36l10 20 22-8-8 22 20 10-22 8 8 22-22-8-10 20-8-20-22 8 8-22-20-8 20-10-8-22 22 8z" fill="#FFC93C" /></g>}
  </svg>
})
/** Теория мен тестке арналған шағын тақта: кадрларды өзі ойнатады */
export function MiniBoard({ world, frames, className = 'mx-auto w-full max-w-sm', labels, speed = 340 }: { world: World; frames: Frame[]; className?: string; labels?: { label: string; x: number; y: number }[]; speed?: number }) {
  const [i, setI] = useState(-1)
  const n = frames.length
  useEffect(() => { setI(-1); if (!n) return; const t = setInterval(() => setI((k) => (k < n - 1 ? k + 1 : k)), speed); return () => clearInterval(t) }, [n, speed])
  const f = frames[Math.min(i, n - 1)]
  return <div className="relative"><Board world={world} hero={f?.hero ?? startHero(world)} crash={f?.crash} stepMs={speed - 40} className={className} />
    {labels && <svg viewBox={`-10 -14 ${world.w * 100 + 20} ${world.h * 100 + 26}`} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden>{labels.map((l) => <text key={l.label} x={l.x * 100 + 50} y={l.y * 100 + 66} textAnchor="middle" fontSize="50" fontWeight="900" fill="#1F41BC">{l.label}</text>)}</svg>}</div>
}
export type { Dir }
