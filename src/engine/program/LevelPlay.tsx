import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eraser, Lightbulb, Pause, Play, Redo2, RotateCcw, Snail, StepForward, Undo2 } from 'lucide-react'
import type { Level } from '@/content/levels'
import { chapters } from '@/content/levels'
import { useApp, useHero } from '@/app/store'
import { Narrator } from '@/components/Narrator'
import { Celebrate, Gems, HeroImage, Modal, Spark, Stars } from '@/components/ui'
import { useNarration } from '@/engine/narration'
import { sfx } from '@/engine/sfx'
import { Board, MiniBoard } from './Board'
import { countBlocks, parse } from './blocks'
import { diagnose, type Diagnosis } from './diagnose'
import { run } from './run'
import { solve } from './solve'
import type { Block, BlockType, RunResult } from './types'
import { blockInfo, Workspace } from './Workspace'
import { buildWorld, startHero } from './world'

const demos: Record<BlockType, { map: string[]; dir: 0 | 1 | 2 | 3; src: string }> = { forward: { map: ['S..'], dir: 1, src: 'F' }, right: { map: ['.S.', '...'], dir: 1, src: 'R F' }, left: { map: ['...', '.S.'], dir: 1, src: 'L F' }, repeat: { map: ['S...F'], dir: 1, src: '4(F)' } }
export function BlockDemo({ type }: { type: BlockType }) {
  const d = demos[type], [k, setK] = useState(0), w = useMemo(() => buildWorld(d), [d]), fr = useMemo(() => run(w, parse(d.src)).frames, [w, d])
  useEffect(() => { const t = setInterval(() => setK((n) => n + 1), 800 * fr.length + 1000); return () => clearInterval(t) }, [fr])
  return <div><MiniBoard key={k} world={w} frames={fr} speed={700} className="mx-auto w-full max-w-xs" /><p className="mt-3 text-center text-lg font-bold">{blockInfo[type].about}</p></div>
}
export interface WinInfo { stars: number; blocks: number; crystals: number }
export function LevelPlay({ level, initial, onProgram, onWin, onFail, next, backTo, backLabel, intro }: {
  level: Level; initial: Block[] | null; onProgram: (p: Block[]) => void; onWin: (w: WinInfo) => { gained: number } | void; onFail: () => void
  next?: { label: string; to: string }; backTo: string; backLabel: string; intro?: string
}) {
  const nav = useNavigate(), age = useApp((s) => s.profile?.age), heroName = useHero((s) => s.hero.name)
  const world = useMemo(() => buildWorld(level), [level]), starter = useMemo(() => (level.starter ? parse(level.starter) : []), [level])
  const ideal = useMemo(() => (level.solution ? countBlocks(parse(level.solution)) : solve(world)?.length ?? 1), [level, world])
  const [hist, setHist] = useState<{ past: Block[][]; now: Block[]; next: Block[][] }>({ past: [], now: initial ?? starter, next: [] })
  const [res, setRes] = useState<RunResult | null>(null), [i, setI] = useState(-1), [mode, setMode] = useState<'idle' | 'run' | 'pause' | 'end'>('idle'), [slow, setSlow] = useState(false)
  const [fails, setFails] = useState(0), [stage, setStage] = useState(0), [diag, setDiag] = useState<Diagnosis | null>(null), [won, setWon] = useState<(WinInfo & { gained: number }) | null>(null), [help, setHelp] = useState<BlockType | null>(null)
  const n = useNarration(`l-${level.id}`), program = hist.now, count = countBlocks(program)
  const busy = mode === 'run' || mode === 'pause'
  const change = (p: Block[]) => { if (busy) return; setHist((h) => ({ past: [...h.past, h.now].slice(-60), now: p, next: [] })); onProgram(p); reset() }
  const reset = () => { setMode('idle'); setI(-1); setRes(null) }
  const undo = () => { const p = hist.past.at(-1); if (!p) return; setHist({ past: hist.past.slice(0, -1), now: p, next: [hist.now, ...hist.next] }); onProgram(p); reset() }
  const redo = () => { const p = hist.next[0]; if (!p) return; setHist({ past: [...hist.past, hist.now], now: p, next: hist.next.slice(1) }); onProgram(p); reset() }
  const opt = { maxBlocks: level.maxBlocks, needLoop: level.needLoop }
  const okRules = (r: RunResult) => r.outcome === 'win' && !(level.maxBlocks && count > level.maxBlocks) && !(level.needLoop && !JSON.stringify(program).includes('repeat'))
  const start = (m: 'run' | 'pause') => { const r = run(world, program); setRes(r); setWon(null); setDiag(null); n.pause(); if (!r.frames.length) { fail(r); setMode('end'); return } setI(m === 'pause' ? 0 : -1); setMode(m) }
  const fail = (r: RunResult) => { const f = fails + 1; setFails(f); setStage(Math.min(4, f)); setDiag(diagnose(world, program, r, opt)); onFail(); sfx('retry') }
  const end = (r: RunResult) => {
    setMode('end')
    if (!okRules(r)) return fail(r)
    const stars = count <= ideal ? 3 : count <= ideal + 2 ? 2 : 1, w = { stars, blocks: count, crystals: world.crystals.length }
    setFails(0); setStage(0); setDiag(null); sfx('win')
    const g = onWin(w); setTimeout(() => setWon({ ...w, gained: g?.gained ?? 0 }), 700)
  }
  const speed = slow ? 1000 : 430, ref = useRef(end); ref.current = end
  const frames = res?.frames ?? [], f = i >= 0 ? frames[Math.min(i, frames.length - 1)] : null
  useEffect(() => { if (!f || mode === 'idle') return; sfx(f.event === 'crash' ? 'crash' : f.event === 'crystal' ? 'crystal' : f.event === 'turn' ? 'turn' : 'step') }, [i]) // eslint-disable-line
  useEffect(() => {
    if (mode !== 'run' || !res) return
    const last = i >= frames.length - 1
    const t = setTimeout(() => (last ? ref.current(res) : setI(i + 1)), i < 0 ? 120 : f?.event === 'loop' ? speed * 0.55 : speed)
    return () => clearTimeout(t)
  }, [mode, i, res]) // eslint-disable-line
  const one = () => { if (mode === 'idle' || mode === 'end') return start('pause'); if (!res) return; if (i >= frames.length - 1) end(res); else { setMode('pause'); setI(i + 1) } }
  const turns = useMemo(() => { let t = world.start.dir as number; return frames.map((k, j) => { const p = j ? frames[j - 1].hero.dir : world.start.dir; const d = (k.hero.dir - p + 4) % 4; t += d === 3 ? -1 : d; return t }) }, [res]) // eslint-disable-line
  const trail = useMemo(() => frames.slice(0, i + 1).map((k) => k.hero).filter((h, j, a) => a.findIndex((q) => q.x === h.x && q.y === h.y) === j), [res, i]) // eslint-disable-line
  const askHint = () => { const s = Math.min(3, stage + 1); setStage(s); setDiag(diagnose(world, program, run(world, program), opt)); sfx('tap') }
  const hero = f?.hero ?? startHero(world), scene = chapters.find((c) => c.id === level.chapter)?.scene ?? 'field'
  const showHint = diag && !busy && !won
  const ctrl = ({ icon: I, label, run: go, off, main, on }: { icon: typeof Play; label: string; run: () => void; off?: boolean; main?: boolean; on?: boolean }) => <button className={`btn ${main ? 'btn-good' : 'btn-soft'} !min-h-12 !px-3 ${on ? '!bg-[var(--press)] !text-white' : ''}`} disabled={off} aria-pressed={on} onClick={go} title={label} aria-label={label}><I size={21} /><span className={main ? '' : 'hidden 2xl:inline'}>{label}</span></button>

  return <div className="flex min-h-dvh flex-col bg-page xl:h-dvh">
    <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-white px-3 py-2 sm:px-5"><button className="icon-btn" onClick={() => nav(backTo)} aria-label={backLabel} title={backLabel}><ArrowLeft /></button>
      <div className="min-w-0 flex-1"><h1 className="text-xl sm:text-2xl">{level.id ? `${level.id}. ` : ''}{level.title}</h1><p className="font-bold text-mute">{level.goal}</p></div>
      <div className="flex items-center gap-3 text-sm font-bold text-mute"><span className="hidden items-center gap-1.5 sm:flex"><Stars n={3} size={15} />{ideal} блок</span>{world.crystals.length > 0 && <Gems n={res ? countBits(hero.mask) : 0} className="text-base" />}{world.crystals.length > 0 && <span>/ {world.crystals.length}</span>}</div></header>
    <main className="grid min-h-0 flex-1 gap-3 p-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.35fr)_232px_minmax(300px,1fr)]">
      <section className="flex min-h-0 min-w-0 flex-col gap-3 md:row-span-2 xl:row-span-1" aria-label="Ойын алаңы">
        <div className="grid min-h-[230px] flex-1 place-items-center card p-2 xl:min-h-0"><Board world={world} hero={hero} turns={turns[i]} theme={scene} stepMs={speed * 0.85} crash={f?.crash} trail={res ? trail : undefined} happy={mode === 'end' && !diag && res?.outcome === 'win'} dots={age === '7-9'}
          marks={showHint && stage >= 2 ? diag.cells : undefined} ghost={showHint && stage >= 4 ? diag.ghost : undefined} className="h-full max-h-[52dvh] w-full xl:max-h-[calc(100dvh-330px)]" /></div>
        {showHint ? <div role="status" data-testid="hint" data-stage={stage} className="flex items-start gap-3 rounded-card bg-[#fff6d9] p-3"><Spark className="w-12 shrink-0" mood="think" /><div className="min-w-0 flex-1"><p className="font-extrabold">{diag.text}</p>
          {stage >= 3 && <p className="mt-1">{diag.explain}</p>}{stage >= 4 && <p className="mt-1 font-bold text-[#8a6206]">Мөлдір кейіпкер жолдың басын көрсетіп тұр. Жалғасын өзің тап.</p>}
          {stage >= 3 && diag.blockId && <button className="btn btn-ghost mt-1 !min-h-9 !px-0" onClick={() => { const b = JSON.stringify(program).split(diag.blockId!)[1]?.match(/"type":"(\w+)"/)?.[1] as BlockType; setHelp(b ?? 'forward') }}>Бұл блок қалай жұмыс істейді?</button>}</div></div>
          : <div className="card p-3">{intro ? <p className="font-bold">{intro}</p> : <Narrator n={n} compact />}</div>}
      </section>
      <Workspace program={program} onChange={change} blocks={level.blocks} locked={busy} active={mode === 'idle' ? null : f} bad={showHint && stage >= 3 ? diag.blockId : undefined} max={level.maxBlocks} count={count} onHelp={setHelp} />
    </main>
    <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-center gap-2 border-t border-line bg-white px-3 py-2.5">
      {mode === 'run' ? ctrl({ icon: Pause, label: 'Кідірту', main: true, run: () => setMode('pause') }) : mode === 'pause' ? ctrl({ icon: Play, label: 'Жалғастыру', main: true, run: () => setMode('run') }) : ctrl({ icon: Play, label: 'Іске қосу', main: true, run: () => start('run') })}
      {ctrl({ icon: StepForward, label: 'Бір қадам', run: one, off: mode === 'run' || !program.length })}{ctrl({ icon: RotateCcw, label: 'Бастапқы орын', run: reset, off: mode === 'idle' })}{ctrl({ icon: Snail, label: 'Баяу', on: slow, run: () => setSlow(!slow) })}
      <i className="mx-1 hidden h-8 w-0.5 bg-line sm:block" />{ctrl({ icon: Undo2, label: 'Қайтару', run: undo, off: busy || !hist.past.length })}{ctrl({ icon: Redo2, label: 'Алға', run: redo, off: busy || !hist.next.length })}{ctrl({ icon: Eraser, label: level.starter ? 'Бастапқы блоктар' : 'Тазалау', run: () => change(starter), off: busy || (!program.length && !starter.length) })}
      <button className="btn btn-lamp !min-h-12" onClick={askHint} disabled={busy}><Lightbulb size={21} />Көмек</button>
    </footer>
    <Modal open={!!help} onClose={() => setHelp(null)} title={help ? blockInfo[help].name : ''}>{help && <BlockDemo type={help} />}</Modal>
    {won && <Celebrate />}
    <Modal open={!!won} onClose={() => setWon(null)} title="Деңгей өтілді!">{won && <div className="text-center" data-testid="won"><HeroImage className="bob mx-auto h-36 w-36" /><div className="my-3 flex justify-center"><Stars n={won.stars} size={40} /></div>
      <p className="text-lg font-extrabold">{heroName ? `${heroName} мәреге жетті.` : 'Мәреге жеттің.'}</p><p className="mt-2 rounded-2xl bg-ice px-4 py-3 font-bold">{level.learned}</p>
      <p className="mt-3 flex items-center justify-center gap-3 text-mute">{won.gained > 0 && <Gems n={won.gained} className="text-navy" />}<span>{`${won.blocks} блок қолдандың`}</span></p>{won.stars < 3 && <p className="mt-1 text-sm text-mute">{`${ideal} блокпен де шешуге болады. Қысқартып көресің бе?`}</p>}
      <div className="mt-5 grid gap-2.5">{next && <button className="btn btn-primary" data-testid="next-level" onClick={() => nav(next.to)}>{next.label}<ArrowRight size={20} /></button>}<button className="btn btn-soft" onClick={() => { setWon(null); reset() }}>Осы деңгейде қалу</button></div></div>}</Modal>
  </div>
}
const countBits = (m: number) => m.toString(2).replace(/0/g, '').length
