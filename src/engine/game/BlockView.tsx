import type { GBlock, GSprite, Script } from './types'
import { cats, defs, hats, type Part, partText } from './blocks'

type Names = Pick<GSprite, 'id' | 'name'>[]
export const Parts = ({ parts, b, sprites }: { parts: Part[]; b: Parameters<typeof partText>[1]; sprites: Names }) => <>{parts.map((p, i) => { const { text, field } = partText(p, b, sprites); return field ? <b key={i} className="rounded-lg bg-white px-1.5 text-navy">{text}</b> : <span key={i}>{text}</span> })}</>
/** Блоктардың тек оқуға арналған көрінісі: сабақ көріністері мен тестте */
export function BlockView({ scripts, sprites, active = [], small, onPick, good, bad }: { scripts: Script[]; sprites: Names; active?: string[]; small?: boolean; onPick?: (id: string) => void; good?: string; bad?: string }) {
  const size = small ? 'min-h-8 px-2.5 py-1 text-[13px] gap-1.5' : 'min-h-10 px-3 py-1.5 text-[15px] gap-1.5'
  const ring = (id: string) => (good === id ? 'ring-4 ring-good ring-offset-1' : bad === id ? 'ring-4 ring-[#e08a4f] ring-offset-1' : active.includes(id) ? 'ring-4 ring-lamp ring-offset-1' : '')
  const list = (l: GBlock[]) => <div className="grid justify-items-start gap-1">{l.map((b) => { const c = cats[defs[b.t].cat]; return <div key={b.id} className={`w-fit rounded-xl ${ring(b.id)}`} style={{ background: c.color, color: c.ink }}>
    <div className={`flex flex-wrap items-center font-extrabold leading-tight ${size} ${onPick ? 'cursor-pointer' : ''}`} {...(onPick ? { role: 'button', tabIndex: 0, 'data-pick': b.id, onClick: () => onPick(b.id), onKeyDown: (e: React.KeyboardEvent) => e.key === 'Enter' && onPick(b.id) } : {})}><Parts parts={defs[b.t].parts} b={b} sprites={sprites} /></div>
    {b.body && <div className="ml-3 min-h-6 rounded-l-xl bg-white py-1 pl-1.5 text-navy">{list(b.body)}</div>}{b.alt && <><div className={`flex items-center font-extrabold ${size}`}>әйтпесе</div><div className="ml-3 min-h-6 rounded-l-xl bg-white py-1 pl-1.5 text-navy">{list(b.alt)}</div></>}{b.body && <div className="h-2" />}</div> })}</div>
  return <div className="grid justify-items-start gap-3">{scripts.map((s) => <div key={s.id} className="grid justify-items-start gap-1"><div className={`flex w-fit flex-wrap items-center rounded-xl rounded-tl-[20px] font-extrabold leading-tight ${size} ${ring(s.id)}`} style={{ background: cats.event.color, color: cats.event.ink }}><Parts parts={hats[s.hat].parts} b={s} sprites={sprites} /></div>{list(s.body)}</div>)}</div>
}
