import { memo, useMemo } from 'react'
import { bgNodes, FRAME } from '@/content/backgrounds'
import { nodeSvg } from '@/engine/drawing/nodes'
import { boxOf, lookSvg } from './looks'
import { BASE, type Game, usedVars } from './runtime'
import { type Assets, type Background, type GameDoc, type GSprite, H, W } from './types'
import { varNames } from './blocks'

// Бұл файл жүктелетін HTML ойынға да кіреді: Tailwind кластары мен дүкендер қолданылмайды.
export const Bg = memo(({ bg }: { bg?: Background }) => {
  const html = useMemo(() => bgNodes(bg).map((n) => nodeSvg(n, 'b')).join(''), [bg])
  return <svg x={-W} y={-H} width={W * 2} height={H * 2} viewBox={`${FRAME.x} ${FRAME.y} ${FRAME.w} ${FRAME.h}`} preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="600" height="600" fill="#fff" /><g dangerouslySetInnerHTML={{ __html: html }} /></svg>
})
const Pic = memo(({ look, costume }: { look: string; costume: number }) => <g dangerouslySetInnerHTML={{ __html: lookSvg(look, costume) }} />)

/** Спрайттың суреті: ортасы (0, 0), 100% кезінде ұзын жағы BASE */
export function Look({ s, assets, costume = 0 }: { s: Pick<GSprite, 'look' | 'img'>; assets: Assets; costume?: number }) {
  const hero = s.look === 'hero' ? assets.hero : null, im = hero ? { url: hero.urls[costume], w: hero.w, h: hero.h } : s.img
  const lean = costume && !(hero?.walk) && s.look !== 'penguin' ? 'rotate(7)' : undefined
  if (im) { const k = BASE / Math.max(im.w, im.h), w = im.w * k, h = im.h * k; return <g transform={lean}><image href={im.url} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="none" style={{ pointerEvents: 'bounding-box' as never }} /></g> }
  if (s.look === 'hero') return <g fill="none" stroke="#1F41BC" strokeWidth="4" strokeDasharray="3 8" strokeLinecap="round"><circle cy="-22" r="18" /><path d="M-26 42q0-40 26-40t26 40z" /></g>
  const b = boxOf(s.look), k = BASE / Math.max(b.w, b.h)
  return <g transform={lean}><g transform={`scale(${k}) translate(${-(b.x + b.w / 2)} ${-(b.y + b.h / 2)})`}><Pic look={s.look} costume={costume} /></g></g>
}
const lines = (t: string) => { const out: string[] = ['']; for (const w of t.split(' ')) { if ((out[out.length - 1] + w).length > 20 && out[out.length - 1]) out.push(w); else out[out.length - 1] += (out[out.length - 1] ? ' ' : '') + w } return out.slice(0, 4) }
export function Bubble({ x, y, text }: { x: number; y: number; text: string }) {
  const ls = lines(text), w = Math.max(...ls.map((l) => l.length)) * 8.6 + 22, h = ls.length * 18 + 14, cx = Math.max(-W + w / 2 + 4, Math.min(W - w / 2 - 4, x)), top = Math.max(-H + 4, y - h - 10)
  return <g pointerEvents="none"><path d={`M${Math.max(cx - w / 2 + 12, Math.min(cx + w / 2 - 12, x)) - 7} ${top + h - 1}l7 12 7-12z`} fill="#fff" stroke="#10205C" strokeWidth="2" /><rect x={cx - w / 2} y={top} width={w} height={h} rx="11" fill="#fff" stroke="#10205C" strokeWidth="2" /><path d={`M${Math.max(cx - w / 2 + 12, Math.min(cx + w / 2 - 12, x)) - 5.5} ${top + h - 1.5}h11`} stroke="#fff" strokeWidth="3" />{ls.map((l, i) => <text key={i} x={cx} y={top + 20 + i * 18} textAnchor="middle" fontSize="14.5" fontWeight="750" fill="#10205C">{l}</text>)}</g>
}
/** Координаталық тор: сабақта және редакторда қосылады */
export const Axes = ({ step = 60 }: { step?: number }) => <g pointerEvents="none" fontSize="11" fontWeight="800" fill="#10205C">
  {Array.from({ length: Math.floor((W * 2) / step) + 1 }, (_, i) => -W + i * step).map((x) => <line key={x} x1={x} x2={x} y1={-H} y2={H} stroke="#1F41BC" strokeOpacity=".22" />)}{Array.from({ length: Math.floor((H * 2) / step) + 1 }, (_, i) => -H + i * step).map((y) => <line key={y} y1={y} y2={y} x1={-W} x2={W} stroke="#1F41BC" strokeOpacity=".22" />)}
  <path d={`M${-W} 0H${W}M0 ${-H}V${H}`} stroke="#C93A30" strokeWidth="2" />
  <g stroke="#fff" strokeWidth="3.5" paintOrder="stroke">{[-180, -120, -60, 60, 120, 180].map((x) => <text key={x} x={x} y="14" textAnchor="middle">{`${x}`.replace('-', '−')}</text>)}{[-120, -60, 60, 120].map((y) => <text key={y} x="6" y={-y + 4}>{`${y}`.replace('-', '−')}</text>)}<text x={W - 14} y="-7" fontSize="15" fill="#C93A30">X</text><text x="9" y={-H + 16} fontSize="15" fill="#C93A30">Y</text><text x="6" y="14">0</text></g></g>

export interface StageProps { doc: GameDoc; game?: Game | null; assets: Assets; level?: number; axes?: boolean; sel?: string | null; onDown?: (id: string | null, e: React.PointerEvent) => void; label?: string; children?: React.ReactNode; hud?: boolean }
export function Stage({ doc, game, assets, level = 1, axes, sel, onDown, label = 'Ойын сахнасы', children, hud = true }: StageProps) {
  const lv = game?.level ?? level, vars = useMemo(() => usedVars(doc), [doc])
  const rows = [...vars.map((v) => [doc.labels?.[v] ?? varNames[v], game?.vars[v] ?? 0] as const), ...(doc.bgs.length > 1 ? [['Деңгей', lv] as const] : [])]
  return <svg viewBox={`${-W} ${-H} ${W * 2} ${H * 2}`} role="img" aria-label={label} style={{ display: 'block', width: '100%', height: '100%', userSelect: 'none', touchAction: onDown ? 'none' : undefined }} data-stage onPointerDown={onDown && ((e) => onDown(null, e))}>
    <Bg bg={doc.bgs[lv - 1]} />{axes && <Axes />}
    {doc.sprites.map((s) => {
      const a = game?.actors[s.id], x = a?.x ?? s.x, y = a?.y ?? s.y, k = (a?.size ?? s.size) / 100
      if ((s.on?.length && !s.on.includes(lv)) || a?.shown === false) return null
      return <g key={s.id} data-sprite={s.id} transform={`translate(${x} ${-y})`} onPointerDown={onDown && ((e) => { e.stopPropagation(); onDown(s.id, e) })} style={{ cursor: onDown ? 'grab' : undefined }}><g transform={`scale(${a?.dir === 'left' ? -k : k} ${k})`}><Look s={s} assets={assets} costume={a?.costume} /></g>
        {sel === s.id && <circle r={48 * k} fill="none" stroke="#FFC93C" strokeWidth="3" strokeDasharray="7 6" />}</g>
    })}
    {game && doc.sprites.map((s) => { const a = game.actors[s.id]; return a.say && a.shown ? <Bubble key={s.id} x={a.x} y={-a.y - (a.h * a.size) / 200} text={a.say} /> : null })}
    {hud && rows.length > 0 && <g pointerEvents="none">{rows.map(([n, v], i) => { const w = `${n}: ${v}`.length * 8.2 + 20; return <g key={n} transform={`translate(${-W + 8} ${-H + 8 + i * 27})`}><rect width={w} height="23" rx="9" fill="#10205C" opacity=".92" /><text x={w / 2} y="16.5" textAnchor="middle" fontSize="13.5" fontWeight="800" fill="#fff" data-var={n}>{n}: {v}</text></g> })}</g>}
    {children}
  </svg>
}
