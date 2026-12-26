import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { CornerUpLeft, CornerUpRight, Flag as FlagIcon, Minus, MoveUp, Plus, Repeat, Trash2, X } from 'lucide-react'
import { sfx } from '@/engine/sfx'
import { contains, find, insert, locate, makeBlock, MAX_TIMES, move, remove, setTimes, type Slot } from './blocks'
import type { Block, BlockType, Frame } from './types'

export const blockInfo: Record<BlockType, { name: string; color: string; dark: string; icon: typeof MoveUp; about: string }> = {
  forward: { name: 'Алға жүр', color: '#1F41BC', dark: '#16308f', icon: MoveUp, about: 'Кейіпкер жебе көрсеткен жаққа бір торкөз жүреді.' },
  right: { name: 'Оңға 90° бұрыл', color: '#0C7C70', dark: '#085a51', icon: CornerUpRight, about: 'Кейіпкер орнында тұрып, оң қолы жаққа бұрылады.' },
  left: { name: 'Солға 90° бұрыл', color: '#C2501F', dark: '#8f3a15', icon: CornerUpLeft, about: 'Кейіпкер орнында тұрып, сол қолы жаққа бұрылады.' },
  repeat: { name: 'Қайтала', color: '#7446C9', dark: '#54309a', icon: Repeat, about: 'Ішіндегі блоктар таңдалған санша рет қайта орындалады.' },
}
interface Drag { type: BlockType; id: string | null; x: number; y: number; slot: Slot | null; trash: boolean }
interface Props {
  program: Block[]; onChange: (p: Block[]) => void; blocks: BlockType[]; locked: boolean
  active?: Frame | null; bad?: string; max?: number; count: number; onHelp: (t: BlockType) => void; children?: ReactNode
}
/** Блоктар палитрасы мен жұмыс алаңы. Басу, сүйреу және пернетақта – үшеуі де істейді. */
export function Workspace({ program, onChange, blocks, locked, active, bad, max, count, onHelp, children }: Props) {
  const [sel, setSel] = useState<string | null>(null), [drag, setDrag] = useState<Drag | null>(null)
  const area = useRef<HTMLDivElement>(null), pal = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null)
  const live = useRef({ program, onChange }); live.current = { program, onChange }

  const near = useCallback((x: number, y: number, id: string | null): Slot | null => {
    const a = area.current?.getBoundingClientRect()
    if (!a || x < a.left - 50 || x > a.right + 50 || y < a.top - 40 || y > a.bottom + 40) return null
    const held = id ? find(live.current.program, id) : null
    let best: Slot | null = null, d = Infinity
    area.current!.querySelectorAll<HTMLElement>('[data-slot]').forEach((s) => {
      const [p, i] = s.dataset.slot!.split(':'); if (held && p && contains(held, p)) return
      const r = s.getBoundingClientRect(), dy = Math.abs(y - (r.top + r.height / 2)), dx = Math.abs(x - 40 - r.left)
      const k = dy + dx * 0.35; if (k < d) { d = k; best = { parent: p || null, index: +i } }
    })
    return best
  }, [])
  const startDrag = (e: React.PointerEvent, type: BlockType, id: string | null) => {
    if (locked || e.button > 0) return
    e.stopPropagation()
    const sx = e.clientX, sy = e.clientY; let on = false, cur: Drag | null = null
    const mv = (ev: PointerEvent) => {
      if (!on && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return
      on = true; ev.preventDefault()
      const p = pal.current?.getBoundingClientRect(), trash = !!id && !!p && ev.clientX > p.left && ev.clientX < p.right && ev.clientY > p.top && ev.clientY < p.bottom
      cur = { type, id, x: ev.clientX, y: ev.clientY, trash, slot: trash ? null : near(ev.clientX, ev.clientY, id) }; setDrag(cur)
    }
    const up = (ev: PointerEvent) => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setDrag(null)
      const { program: pr, onChange: ch } = live.current
      if (!on) { if (ev.type === 'pointerup') id ? setSel((s) => (s === id ? null : id)) : add(type); return }
      if (ev.type !== 'pointerup' || !cur) return
      if (cur.trash && id) { ch(remove(pr, id)); sfx('retry') } else if (cur.slot) { ch(id ? move(pr, id, cur.slot) : insert(pr, cur.slot, makeBlock(type))); sfx('place') }
    }
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up)
  }
  const add = (type: BlockType) => {
    const { program: pr, onChange: ch } = live.current, b = makeBlock(type)
    const s = sel ? find(pr, sel) : null
    if (s?.type === 'repeat') ch(insert(pr, { parent: s.id, index: s.body.length }, b))
    else if (s) { const l = locate(pr, s.id)!; ch(insert(pr, { parent: l.parent, index: l.index + 1 }, b)); setSel(b.id) }
    else ch([...pr, b])
    // Жаңа цикл бірден таңдалады, сонда келесі блок соның ішіне түседі
    if (type === 'repeat') setSel(b.id)
    sfx('place')
  }
  useEffect(() => { if (sel && !find(program, sel)) setSel(null) }, [program, sel])
  useEffect(() => { if (!sel) end.current?.scrollIntoView({ block: 'nearest' }) }, [count, sel])
  const key = (e: React.KeyboardEvent, id: string) => {
    if (locked) return
    const l = locate(program, id)!; const stop = () => { e.preventDefault(); e.stopPropagation() }
    if (e.key === 'Delete' || e.key === 'Backspace') { stop(); onChange(remove(program, id)) }
    else if (e.key === 'ArrowUp' && l.index > 0) { stop(); onChange(move(program, id, { parent: l.parent, index: l.index - 1 })) }
    else if (e.key === 'ArrowDown') { stop(); onChange(move(program, id, { parent: l.parent, index: l.index + 2 })) }
    else if (e.key === 'Enter' || e.key === ' ') { stop(); setSel(sel === id ? null : id) }
  }
  const slotLine = ({ parent, index, last }: { parent: string | null; index: number; last?: boolean }) => {
    const on = drag?.slot && drag.slot.parent === parent && drag.slot.index === index
    return <div data-slot={`${parent ?? ''}:${index}`} className={`relative transition-[height] ${on ? 'h-10' : last ? 'h-3' : 'h-1.5'}`}>{on && <i className="absolute inset-x-0 inset-y-1 rounded-xl border-[3px] border-dashed border-royal bg-royal/10" />}</div>
  }
  let order = 0
  const List = (list: Block[], parent: string | null): ReactNode => <>
    {list.map((b, i) => {
      const f = blockInfo[b.type], run = active?.blockId === b.id, loop = active?.loops.find((l) => l.id === b.id), I = f.icon, n = ++order
      return <div key={b.id}>{slotLine({ parent: parent, index: i })}
        <div role="group" tabIndex={0} aria-label={`${n}. ${f.name}${b.type === 'repeat' ? ` ${b.times} рет` : ''}`} data-block={b.type} data-id={b.id} onKeyDown={(e) => { if (e.target === e.currentTarget) key(e, b.id) }}
          className={`w-fit rounded-2xl text-white transition-[box-shadow,opacity] ${drag?.id === b.id ? 'opacity-35' : ''} ${run || loop ? 'shadow-[0_0_0_4px_#fff,0_0_0_8px_#ffc93c]' : bad === b.id ? 'shadow-[0_0_0_4px_#fff,0_0_0_8px_#e8483f]' : sel === b.id ? 'shadow-[0_0_0_3px_#fff,0_0_0_6px_#1f41bc]' : ''}`} style={{ background: f.color }}>
          <div className={`flex min-h-12 touch-none select-none items-center gap-2 pl-3 pr-1 font-extrabold ${locked ? '' : 'cursor-grab active:cursor-grabbing'}`} onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) return; startDrag(e, b.type, b.id) }}>
            <I size={21} strokeWidth={2.8} className="shrink-0" /><span>{f.name}</span>
            {b.type === 'repeat' && <span className="flex items-center rounded-xl bg-white/20"><button disabled={locked} className="grid h-9 w-9 place-items-center" onClick={() => onChange(setTimes(program, b.id, b.times - 1))} aria-label="Қайталау санын азайту"><Minus size={18} /></button>
              <input aria-label="Қайталау саны" inputMode="numeric" disabled={locked} value={b.times} onFocus={(e) => e.target.select()} onChange={(e) => { const v = parseInt(e.target.value.replace(/\D/g, '').slice(-2)); if (v) onChange(setTimes(program, b.id, Math.min(MAX_TIMES, v))) }} className="h-8 w-9 rounded-lg bg-white text-center text-lg font-extrabold text-navy" />
              <button disabled={locked} className="grid h-9 w-9 place-items-center" onClick={() => onChange(setTimes(program, b.id, b.times + 1))} aria-label="Қайталау санын көбейту"><Plus size={18} /></button></span>}
            {b.type === 'repeat' && <span className="text-sm">{loop ? `${loop.round}/${b.times}` : 'рет'}</span>}
            <button disabled={locked} onClick={() => onChange(remove(program, b.id))} className="grid h-10 w-9 place-items-center rounded-lg opacity-70 hover:opacity-100 disabled:opacity-20" aria-label={`«${f.name}» блогын өшіру`}><X size={18} /></button>
          </div>
          {b.type === 'repeat' && <div className="ml-4 min-h-14 min-w-44 rounded-l-2xl bg-white px-2 pb-1.5 text-navy" style={{ marginRight: 0 }}>{b.body.length ? List(b.body, b.id) : <>{slotLine({ parent: b.id, index: 0 })}<p className="px-2 py-2 text-sm font-bold text-mute">Осында блок сал</p></>}</div>}
          {b.type === 'repeat' && <div className="h-3.5" />}
        </div></div>
    })}{slotLine({ parent: parent, index: list.length, last: true })}</>
  const T = drag && blockInfo[drag.type]
  return <>
    <section ref={pal} aria-label="Блоктар" className={`flex min-w-0 flex-col gap-2 rounded-card p-3 transition-colors ${drag?.id ? (drag.trash ? 'bg-[#ffd9cf]' : 'bg-[#fff0ea]') : 'bg-white'}`}>
      {drag?.id ? <div className="grid min-h-32 flex-1 place-items-center text-center font-extrabold text-warn"><span><Trash2 className="mx-auto mb-1" />Өшіру үшін осында таста</span></div> : <>
        <h2 className="text-lg">Блоктар</h2>
        {[['Қозғалыс', blocks.filter((b) => b !== 'repeat')], ['Цикл', blocks.filter((b) => b === 'repeat')]].map(([t, bs]) => bs.length > 0 && <div key={t as string}><h3 className="mb-1.5 text-sm text-mute">{t as string}</h3><div className="flex flex-wrap gap-2 xl:flex-col">{(bs as BlockType[]).map((b) => { const f = blockInfo[b], I = f.icon; return <div key={b} className="flex items-center gap-1"><button disabled={locked} data-add={b} onPointerDown={(e) => startDrag(e, b, null)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); add(b) } }}
          className="flex min-h-12 flex-1 touch-none select-none items-center gap-2 rounded-2xl px-3 text-left text-[15px] font-extrabold leading-tight text-white disabled:opacity-50" style={{ background: f.color, boxShadow: `0 4px 0 ${f.dark}` }}><I size={21} strokeWidth={2.8} className="shrink-0" />{f.name}</button>
          <button className="grid h-10 w-8 shrink-0 place-items-center rounded-xl font-black text-royal hover:bg-ice" onClick={() => onHelp(b)} aria-label={`«${f.name}» блогы не істейді?`}>?</button></div> })}</div></div>)}</>}
    </section>
    <section aria-label="Бағдарлама" className="flex min-h-[260px] min-w-0 flex-col rounded-card bg-white p-3">
      <div className="mb-1 flex items-center justify-between"><h2 className="text-lg">Бағдарламам</h2><span className={`rounded-full px-3 py-1 text-sm font-extrabold tabular-nums ${max && count > max ? 'bg-warn-soft text-warn' : 'bg-ice text-royal'}`} data-testid="count">{max ? `${count} / ${max} блок` : `${count} блок`}</span></div>
      <div ref={area} className="min-h-0 flex-1 overflow-auto p-2" onClick={(e) => e.target === e.currentTarget && setSel(null)}>
        <div className="flex min-h-12 w-fit items-center gap-2 rounded-2xl rounded-tl-[26px] bg-lamp px-4 font-extrabold"><FlagIcon size={20} />Баста</div>
        {List(program, null)}{!program.length && <p className="px-2 py-4 font-bold text-mute">Блокты бас немесе осында сүйреп әкел.</p>}<div ref={end} />
      </div>{children}</section>
    {T && drag && <div className="pointer-events-none fixed z-50 flex min-h-12 items-center gap-2 rounded-2xl px-3 font-extrabold text-white shadow-2xl" style={{ left: drag.x - 30, top: drag.y - 24, background: T.color, rotate: '-3deg' }}><T.icon size={21} />{T.name}</div>}
  </>
}
