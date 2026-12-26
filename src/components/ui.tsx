import { AnimatePresence, motion } from 'framer-motion'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { Gem, Star, X } from 'lucide-react'
import { type DNode, nodeSvg } from '@/engine/drawing/nodes'
import { picture } from '@/content/art'
import { useApp, useHero } from '@/app/store'

/** Пішіндер тізімін SVG ішінде салады */
export function Shapes({ nodes, prefix = '' }: { nodes: DNode[]; prefix?: string }) {
  return <g dangerouslySetInnerHTML={{ __html: nodes.map((n) => nodeSvg(n, prefix)).join('') }} />
}
export function Pic({ id, className, label }: { id: string; className?: string; label?: string }) {
  return <svg viewBox="0 0 600 600" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label}><Shapes nodes={picture(id)} prefix={useId().replace(/\W/g, '')} /></svg>
}
/** Сахна ішіндегі кішірейтілген сурет. (x, y) – табанының ортасы. */
export function At({ id, x, y, s, rot = 0, flip, o = 1 }: { id: string; x: number; y: number; s: number; rot?: number; flip?: boolean; o?: number }) {
  const k = s / 600
  return <g opacity={o} transform={`translate(${x} ${y}) rotate(${rot}) scale(${flip ? -k : k} ${k}) translate(-300 -560)`}><Shapes nodes={picture(id)} /></g>
}
export function HeroImage({ className = '', alt }: { className?: string; alt?: string }) {
  const { hero } = useHero()
  if (!hero.sprite) return null
  return <img src={hero.sprite.url} alt={alt ?? (hero.name || 'Кейіпкерің')} className={`object-contain ${className}`} draggable={false} />
}
export const Stars = ({ n, size = 18 }: { n: number; size?: number }) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`Үш жұлдыздан ${n}`}>
    {[1, 2, 3].map((i) => <Star key={i} size={size} strokeWidth={2.2} className={i <= n ? 'fill-lamp text-[#d99f12]' : 'fill-[#e3eafa] text-[#b9c7e8]'} />)}
  </span>
)
export const Gems = ({ n, className = '' }: { n: number; className?: string }) => (
  <span className={`inline-flex items-center gap-1.5 font-extrabold tabular-nums ${className}`}><Gem size={18} className="fill-gem/40 text-[#1487b8]" aria-hidden />{n}<span className="sr-only"> кристалл</span></span>
)
export function Bar({ value, label, color = 'bg-royal' }: { value: number; label: string; color?: string }) {
  const v = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className="h-3.5 overflow-hidden rounded-full bg-[#dbe5f9]">
    <div className={`h-full rounded-full transition-[width] duration-700 ${color}`} style={{ width: `${v}%` }} />
  </div>
}
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    box.current?.focus()
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !box.current) return
      const f = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea')]
      if (!f.length) return
      const a = document.activeElement
      if (e.shiftKey && (a === f[0] || a === box.current)) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus() }
    }
    addEventListener('keydown', k)
    return () => { removeEventListener('keydown', k); prev?.focus?.() }
  }, [open])
  return <AnimatePresence>{open && (
    <motion.div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/60 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal aria-label={title} initial={{ y: 24, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 16, opacity: 0 }}
        className={`relative w-full rounded-[26px] bg-white p-6 shadow-2xl outline-none ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="mb-3 flex items-start justify-between gap-3"><h2 className="pt-1.5 text-2xl">{title}</h2><button className="icon-btn -mr-2" onClick={onClose} aria-label="Жабу"><X /></button></div>
        {children}
      </motion.div>
    </motion.div>)}</AnimatePresence>
}
export function Confirm({ open, title, text, yes, onYes, onClose }: { open: boolean; title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
  return <Modal open={open} onClose={onClose} title={title}><p className="mb-6 text-lg text-mute">{text}</p>
    <div className="flex flex-wrap justify-end gap-3"><button className="btn btn-soft" onClick={onClose}>Бас тарту</button><button className="btn btn-danger" onClick={() => { onYes(); onClose() }}>{yes}</button></div></Modal>
}
export const Loading = ({ text = 'Жүктеліп жатыр…' }: { text?: string }) => (
  <div className="grid h-full min-h-[50vh] place-items-center" role="status"><div className="text-center"><svg viewBox="0 0 600 600" className="mx-auto w-20 animate-spin [animation-duration:5s]" aria-hidden><circle cx="300" cy="300" r="300" fill="#3a63dd" /><Shapes nodes={picture('flake')} /></svg><p className="mt-3 font-bold text-mute">{text}</p></div></div>
)
export function Empty({ pic, title, text, children }: { pic: string; title: string; text: string; children?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 rounded-[26px] bg-ice px-6 py-12 text-center"><Pic id={pic} className="w-32" /><h2 className="text-2xl">{title}</h2><p className="max-w-md text-mute">{text}</p>{children}</div>
}
/** Салтанат: аспаннан түсетін қар мен кристалдар */
export function Celebrate() {
  const calm = useApp((s) => s.settings.reducedMotion)
  if (calm) return null
  return <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden>
    {Array.from({ length: 34 }, (_, i) => {
      const x = (i * 37) % 100, c = ['#39C6F4', '#FFC93C', '#1F41BC', '#FFFFFF', '#37B983'][i % 5]
      return <motion.span key={i} className="absolute top-0 block" style={{ left: `${x}%`, width: 9 + (i % 4) * 4, height: 9 + (i % 4) * 4, background: c, borderRadius: i % 3 ? 4 : 99, boxShadow: c === '#FFFFFF' ? '0 0 0 1px #cfe' : undefined }}
        initial={{ y: -40, rotate: 0, opacity: 1 }} animate={{ y: '105vh', rotate: 360 + i * 20, opacity: [1, 1, 0] }} transition={{ duration: 2.2 + (i % 5) * 0.35, delay: (i % 9) * 0.07, ease: 'easeIn' }} />
    })}
  </div>
}
/** Ұшқын – жолбасшы кристалл. Оқушының кейіпкерін алмастырмайды, тек түсіндіреді. */
export function Spark({ className = 'w-20', mood = 'calm', talking }: { className?: string; mood?: 'calm' | 'happy' | 'think'; talking?: boolean }) {
  return <svg viewBox="0 0 120 130" className={className} aria-hidden>
    <g className="bob" style={{ transformOrigin: '60px 65px' }}>
      <path d="M60 6 L98 46 L60 118 L22 46Z" fill="#39C6F4" /><path d="M60 6 L98 46 L60 46Z" fill="#8FE6FF" /><path d="M60 6 L22 46 L60 46Z" fill="#C9F5FF" /><path d="M60 118 L98 46 L60 46Z" fill="#1D9FD8" />
      <circle cx="60" cy="56" r="25" fill="#fff" opacity=".94" />
      {mood === 'happy' ? <><path d="M46 55q5-7 10 0M64 55q5-7 10 0" fill="none" stroke="#10205C" strokeWidth="4" strokeLinecap="round" /></> : <><circle cx="51" cy={mood === 'think' ? 50 : 54} r="4.4" fill="#10205C" /><circle cx="69" cy={mood === 'think' ? 50 : 54} r="4.4" fill="#10205C" /></>}
      {talking ? <ellipse cx="60" cy="67" rx="5" ry="4" fill="#E8483F"><animate attributeName="ry" values="1.5;5;2.5;4.5;1.5" dur=".7s" repeatCount="indefinite" /></ellipse> : <path d={mood === 'think' ? 'M55 68h10' : 'M52 64q8 9 16 0'} fill="none" stroke="#10205C" strokeWidth="3.6" strokeLinecap="round" />}
      <path d="M34 80q26 16 52 0l-3 9q-23 13-46 0z" fill="#FF8A1F" /><path d="M74 88l8 22 9-4-7-22z" fill="#F0762E" />
    </g>
  </svg>
}
