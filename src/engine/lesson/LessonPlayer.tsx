import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, Eye, Lightbulb, RotateCcw, SkipForward, X } from 'lucide-react'
import { useStore } from 'zustand'
import { useApp } from '@/app/store'
import { db, newId } from '@/app/db'
import { Celebrate, Gems, Spark } from '@/components/ui'
import { Narrator } from '@/components/Narrator'
import { DrawBoard } from '@/engine/drawing/DrawBoard'
import { createEditor } from '@/engine/drawing/store'
import { checkAll } from '@/engine/drawing/rules'
import { demoAt, demoLength } from '@/engine/drawing/demo'
import { makeSprite } from '@/engine/drawing/raster'
import { useNarration } from '@/engine/narration'
import { sfx } from '@/engine/sfx'
import { scenes } from '@/scenes'
import { activities } from './activities'
import { PlayScene } from './PlayScene'
import type { Lesson, LessonStep } from './types'

/** Кідіртуге болатын сағат: көрсетілімнің уақыты */
export function useClock(run: boolean, speed: number, key: unknown) {
  const [t, setT] = useState(0)
  const v = useRef(0)
  useEffect(() => { v.current = 0; setT(0) }, [key])
  useEffect(() => {
    if (!run) return
    let r = 0, last = performance.now()
    const f = (n: number) => { v.current += (Math.min(250, n - last) / 1000) * speed; last = n; setT(v.current); r = requestAnimationFrame(f) }
    r = requestAnimationFrame(f)
    return () => cancelAnimationFrame(r)
  }, [run, speed, key])
  return t
}

export function LessonPlayer({ lesson }: { lesson: Lesson }) {
  const nav = useNavigate()
  const { activities: prog, goStep, crystals } = useApp()
  const p = prog[lesson.id]
  const [end, setEnd] = useState(false)
  const idx = Math.min(p?.step ?? 0, lesson.steps.length - 1)
  const step = lesson.steps[idx], doneSteps = p?.doneSteps ?? []
  const go = (i: number) => {
    if (i >= lesson.steps.length) { setEnd(true); sfx('win'); return }
    goStep(lesson.id, Math.max(0, i))
  }
  if (end) return <Finish lesson={lesson} onBack={() => { setEnd(false); goStep(lesson.id, 0) }} />
  return <div className="flex h-dvh flex-col bg-ice">
    <header className="flex items-center gap-3 bg-white px-3 py-2 sm:px-5">
      <button className="icon-btn" onClick={() => nav('/home')} aria-label="Сабақтан шығу"><X /></button>
      <div className="flex min-w-0 flex-1 gap-1" role="navigation" aria-label="Сабақ қадамдары">{lesson.steps.map((s, i) => { const ok = doneSteps.includes(s.id), can = ok || i <= idx || (i > 0 && doneSteps.includes(lesson.steps[i - 1].id)) || s.optional && p?.done; return <button key={s.id} disabled={!can} onClick={() => go(i)} aria-label={`${i + 1}. ${s.title}${ok ? ', орындалды' : ''}`} aria-current={i === idx ? 'step' : undefined} title={s.title} className="group flex h-9 min-w-0 flex-1 items-center"><i className={`h-3 w-full rounded-full transition-colors ${i === idx ? 'bg-lamp ring-2 ring-[#d99f12]' : ok ? 'bg-good' : 'bg-[#d3dff6]'} ${can ? 'group-hover:opacity-70' : ''}`} /></button> })}</div>
      <Gems n={crystals} />
    </header>
    <StepView key={step.id} lesson={lesson} step={step} idx={idx} done={doneSteps.includes(step.id)} onGo={go} />
  </div>
}

function StepView({ lesson, step, idx, done, onGo }: { lesson: Lesson; step: LessonStep; idx: number; done: boolean; onGo: (i: number) => void }) {
  const { settings, profile, completeStep, completeActivity, mistake } = useApp()
  const a = step.requiredAction, watch = a.kind === 'watch'
  const hasDemo = !!step.demonstration || !!step.animationTimeline
  const [phase, setPhase] = useState<'demo' | 'do'>(hasDemo ? 'demo' : 'do')
  const [solved, setSolved] = useState(false)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [fails, setFails] = useState(0)
  const [hint, setHint] = useState(-1)
  const [round, setRound] = useState(0)
  const n = useNarration(step.narration)
  const young = profile?.age === '7-9'

  const editor = useMemo(() => (a.kind === 'draw' ? createEditor(a.seed, a.past) : null), [a])
  const len = step.animationTimeline ? demoLength(step.animationTimeline) : 0
  const paused = !n.playing && !n.ended
  const clock = useClock(phase === 'demo' && !!step.animationTimeline && !paused, settings.speed, round)
  const frame = phase === 'demo' && step.animationTimeline && a.kind === 'draw' ? demoAt(step.animationTimeline, a.seed, clock) : null
  useEffect(() => { if (frame?.done || (len && clock > len)) setPhase('do') }, [frame?.done, clock, len])
  // Көрініс біткен соң тапсырмаға өту
  useEffect(() => { if (n.ended && phase === 'demo' && step.demonstration && !watch) setPhase('do') }, [n.ended, phase, step.demonstration, watch])

  const finish = useCallback((msg?: string) => {
    setSolved(true); setNote({ ok: true, text: msg ?? step.successMessage }); setHint(-1); sfx('good')
    completeStep(lesson.id, step.id, idx, step.reward)
    const have = useApp.getState().activities[lesson.id]?.doneSteps ?? []
    if (lesson.steps.every((s) => s.optional || have.includes(s.id))) completeActivity(lesson.id, { xp: 25, crystals: 2 })
  }, [completeActivity, completeStep, idx, lesson, step])
  const miss = useCallback((msg?: string) => {
    setNote({ ok: false, text: msg ?? step.errorMessage }); mistake(lesson.id); sfx('retry')
    setFails((f) => { const v = f + 1; if (v >= (young ? 1 : 2)) setHint((h) => Math.max(h, Math.min(step.hints.length - 1, v - (young ? 1 : 2)))); return v })
  }, [lesson.id, mistake, step, young])
  const replayDemo = () => { setPhase('demo'); setRound((r) => r + 1); setNote(null); n.replay() }
  const next = () => { if (watch && !done) { completeStep(lesson.id, step.id, idx, step.reward); const have = useApp.getState().activities[lesson.id]?.doneSteps ?? []; if (lesson.steps.every((s) => s.optional || have.includes(s.id))) completeActivity(lesson.id, { xp: 25, crystals: 2 }) } onGo(idx + 1) }
  const Scene = typeof step.demonstration === 'string' ? scenes[step.demonstration] : step.demonstration ? PlayScene : null, demo = typeof step.demonstration === 'object' ? step.demonstration : undefined
  const Act = activities[a.kind]
  const demoScene = phase === 'demo' && Scene

  return <>
    <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
      <div className={`mx-auto flex min-h-full flex-col ${a.kind === 'draw' || a.kind === 'game' ? 'max-w-[1280px]' : 'max-w-5xl'}`}>
        <div className="mb-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center"><h1 className="text-2xl sm:text-3xl">{step.title}</h1>{step.optional && <span className="rounded-full bg-lamp px-3 py-0.5 text-sm font-extrabold">Қалауың бойынша</span>}</div>
        {demoScene || (watch && Scene) ? <div className="mx-auto aspect-video w-full max-w-[min(100%,calc((100dvh-290px)*1.78))] overflow-hidden rounded-[26px] bg-white shadow-[0_0_0_2px_#d5dff5]" data-testid="scene"><Scene seg={n.seg} segP={n.segP} t={n.t} demo={demo!} /></div>
          : a.kind === 'draw' && editor ? <DrawStep key={round > 900 ? 1 : 0} step={step} editor={editor} frame={frame} solved={solved} onSolve={finish} onMistake={miss} fails={fails} />
          : Act ? <div className={a.kind === 'game' ? '' : 'my-auto rounded-[26px] py-2'}><Act action={a} step={step} solved={solved} onSolve={finish} onMistake={miss} /></div> : null}
        {hint >= 0 && !solved && step.hints[hint] && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-4 flex max-w-2xl items-center gap-3 rounded-[22px] bg-[#fff6d9] px-4 py-3" role="status"><Lightbulb className="shrink-0 text-[#b98208]" /><p className="font-bold">{step.hints[hint]}</p>{hint < step.hints.length - 1 && <button className="btn btn-ghost shrink-0 !min-h-10 !px-3" onClick={() => setHint(hint + 1)}>Тағы</button>}</motion.div>}
      </div>
    </main>
    <AnimatePresence>{note && <motion.div key={note.text} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ opacity: 0 }} role="status" className={`flex items-center justify-center gap-3 px-4 py-3 text-center font-extrabold ${note.ok ? 'bg-good-soft text-good' : 'bg-warn-soft text-warn'}`} data-testid={note.ok ? 'ok' : 'miss'}>{note.ok && <Check className="shrink-0" />}<span>{note.text}</span>{note.ok && !done && step.reward.crystals ? <Gems n={step.reward.crystals} /> : null}</motion.div>}</AnimatePresence>
    <footer className="border-t-2 border-line bg-white px-3 py-2.5 sm:px-6"><div className="mx-auto grid max-w-[1280px] items-center gap-2 lg:grid-cols-[minmax(0,1fr)_auto]">
      <Narrator n={n} />
      <div className="flex flex-wrap items-center justify-end gap-2">
        <button className="btn btn-soft !px-3" disabled={!idx} onClick={() => onGo(idx - 1)} aria-label="Алдыңғы қадам"><ArrowLeft size={20} /></button>
        {hasDemo && !watch && (phase === 'demo' ? <button className="btn btn-soft" onClick={() => setPhase('do')}>Өзім жасаймын</button> : <button className="btn btn-soft !px-3" onClick={replayDemo} aria-label="Көрсетілімді қайталау" title="Көрсетілімді қайталау"><Eye size={20} /></button>)}
        {!watch && phase === 'do' && !solved && step.hints.length > 0 && <button className="btn btn-lamp" onClick={() => setHint(Math.min(step.hints.length - 1, hint + 1))}><Lightbulb size={20} />Көмек</button>}
        {step.optional && !solved && !done && <button className="btn btn-soft" onClick={() => onGo(idx + 1)}><SkipForward size={20} />Өткізу</button>}
        <button className={`btn ${solved || (watch && n.ended) ? 'btn-good' : 'btn-primary'}`} disabled={!watch && !solved && !done} onClick={next} data-testid="next">{watch && !done && !n.ended ? 'Түсіндім' : 'Жалғастыру'}<ArrowRight size={20} /></button>
      </div></div></footer>
  </>
}

function DrawStep({ step, editor, frame, solved, onSolve, onMistake, fails }: { step: LessonStep; editor: ReturnType<typeof createEditor>; frame: ReturnType<typeof demoAt> | null; solved: boolean; onSolve: (m?: string) => void; onMistake: (m?: string) => void; fails: number }) {
  const a = step.requiredAction
  const log = useStore(editor, (s) => s.log)
  const free = a.kind === 'draw' && !a.ui.length
  const own = step.id === 'tree-own' || free
  const sent = useRef(false)
  if (a.kind !== 'draw') return null
  const evaluate = () => { const s = editor.getState(); return checkAll(step.validationRules ?? [], s.nodes, a.seed, s.log) }
  const win = async () => {
    if (sent.current) return
    sent.current = true
    if (own) try {
      const nodes = editor.getState().nodes, sp = await makeSprite(nodes, 300), now = Date.now()
      await db.put({ id: newId(), name: step.title.replace('Өз бетіңше: ', ''), createdAt: now, updatedAt: now, thumb: sp?.url ?? '', data: { kind: 'drawing', nodes } })
    } catch { /* сақтау мүмкін болмаса да, жаттығу орындалды */ }
    onSolve()
  }
  return <div className="flex-1 lg:[--board-chrome:385px]">
    <AutoCheck on={!solved && !own && !frame} log={log.length} test={() => evaluate().ok} onOk={win} />
    <DrawBoard editor={editor} ui={a.ui} guide={a.guide} demo={frame} backdrop={a.backdrop} stage={a.stage} highlight={!frame && !solved && fails >= 1 ? step.highlightedElement : null} />
    {!solved && !frame && <div className="mt-3 flex justify-center gap-3"><button className="btn btn-soft" onClick={() => editor.getState().load(a.seed, a.past)}><RotateCcw size={19} />Басынан</button><button className="btn btn-primary" data-testid="check" onClick={() => { const r = evaluate(); r.ok ? win() : onMistake(r.hint) }}><Check size={20} />{own ? 'Дайын' : 'Тексеру'}</button></div>}
  </div>
}
function AutoCheck({ on, log, test, onOk }: { on: boolean; log: number; test: () => boolean; onOk: () => void }) {
  const f = useRef({ test, onOk }); f.current = { test, onOk }
  useEffect(() => { if (!on || !log) return; const t = setTimeout(() => f.current.test() && f.current.onOk(), 450); return () => clearTimeout(t) }, [on, log])
  return null
}

function Finish({ lesson, onBack }: { lesson: Lesson; onBack: () => void }) {
  const nav = useNavigate(), a = useApp((s) => s.activities[lesson.id])
  const must = lesson.steps.filter((s) => !s.optional), left = must.filter((s) => !a?.doneSteps.includes(s.id))
  const goStep = useApp((s) => s.goStep)
  return <div className="grid min-h-dvh place-items-center bg-ice p-5">{!left.length && <Celebrate />}<div className="w-full max-w-lg rounded-[28px] bg-white p-8 text-center"><Spark className="mx-auto w-28" mood={left.length ? 'think' : 'happy'} />
    <h1 className="mt-3 text-3xl">{left.length ? 'Сәл ғана қалды' : 'Сабақ аяқталды!'}</h1><p className="mt-2 text-lg text-mute">{left.length ? `«${left[0].title}» қадамы әлі орындалмаған.` : `«${lesson.title}» сабағының ${a?.doneSteps.length ?? 0} қадамын орындадың.`}</p>
    <div className="mt-6 grid gap-3">{left.length ? <button className="btn btn-primary" onClick={() => { goStep(lesson.id, lesson.steps.indexOf(left[0])); onBack2() }}>Сол қадамға оралу</button> : <button className="btn btn-primary" onClick={() => nav('/home')}>Бүгінгі бетке оралу<ArrowRight size={20} /></button>}<button className="btn btn-soft" onClick={onBack}>Басынан қайталау</button>{left.length > 0 && <button className="btn btn-ghost" onClick={() => nav('/home')}>Бүгінгі бетке оралу</button>}</div></div></div>
  function onBack2() { const i = lesson.steps.indexOf(left[0]); onBack(); goStep(lesson.id, i) }
}
