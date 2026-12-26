import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Heart, Pencil } from 'lucide-react'
import { Shapes } from '@/components/ui'
import { wholeTemplate } from '@/content/art'
import { B, C, D, game, hero, L, On, R, sprite, U, walk } from '@/content/build'
import { labs } from '@/content/day5/labs'
import type { Sprite } from '@/engine/drawing/raster'
import { bbox, center } from '@/engine/drawing/nodes'
import { BlockView } from '@/engine/game/BlockView'
import { partial } from '@/engine/game/blocks'
import { dimsFor } from '@/engine/game/looks'
import { createGame, seeded, type Game } from '@/engine/game/runtime'
import { Stage } from '@/engine/game/Stage'
import type { Assets } from '@/engine/game/types'
import { loadKit } from '@/engine/circuit/models'
import { createScene, needs, type SceneApi } from '@/engine/circuit/scene'
import { heroAt, idle, output, start } from '@/engine/circuit/sim'
import type { Cfg, Env, LabId, WireSpec } from '@/engine/circuit/types'

type Act = 'open' | 'wire' | 'traffic' | 'street' | 'parking'
export type Shot = { v: 'game'; seed: number } | { v: 'draw' } | { v: 'world' } | { v: 'blocks' } | { v: 'lab'; act: Act }
/** t – көріністің басынан бергі секунд, sec – ұзақтығы */
export interface VP { t: number; sec: number; pic: Sprite }
const cl = (x: number) => Math.max(0, Math.min(1, x)), ease = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k) }
const fox = wholeTemplate('fox')
const toAssets = (p: Sprite): Assets => ({ hero: { urls: [p.url, p.url], w: p.w, h: p.h, walk: false, name: 'Түлкі' } })
/** Сахна 4:3, ал телефон тік: сахна экранды толық жабады, екі шеті кесіледі. Сондықтан заттар ортада (x −65…65) тұрады. */
const Cover = ({ children }: { children: ReactNode }) => <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: 'max(100cqw, 133.4cqh)', aspectRatio: '4 / 3' }}>{children}</div>

/* ── Нағыз ойын: сол қозғалтқыш, тек пернелерді бағдарлама басады ── */
const sample = game('field', [
  sprite('tree', 'Шырша', 'tree', 62, -52, [], 105), sprite('gem', 'Кристалл', 'crystal', 40, -80, [On.touch('hero', B.add('score', 1), B.hide(), B.wait(0.15), B.goto([-58, 58], [-120, 40]), B.show())], 46),
  sprite('ball', 'Қар домалағы', 'snowball', -40, 170, [On.start(B.forever(B.goto([-60, 60], 170), B.repeat(70, B.y(-5), B.wait(0.02)))), On.touch('hero', B.add('lives', -1), B.goto([-60, 60], 170))], 46),
  hero(-45, -100, [On.start(B.set('score', 0), B.set('lives', 3)), ...walk(4)], 78)])
const pilot = (g: Game) => {
  const h = g.actors.hero, k = g.actors.gem, b = g.actors.ball, near = Math.abs(b.x - h.x) < 52 && b.y > h.y - 20 && b.y - h.y < 130, out: string[] = []
  if (near) out.push((h.x > b.x && h.x < 58) || h.x < -58 ? R : L)
  else if (Math.abs(k.x - h.x) > 6) out.push(k.x > h.x ? R : L)
  if (Math.abs(k.y - h.y) > 6) out.push(k.y > h.y ? U : D)
  return out
}
function Play({ t, pic, seed }: VP & { seed: number }) {
  const assets = useMemo(() => toAssets(pic), [pic]), g = useMemo(() => createGame(sample, dimsFor(assets), seeded(seed)), [assets, seed])
  while (g.t < t) g.step({ keys: new Set(pilot(g)) })
  return <><Cover><Stage doc={sample} game={g} assets={assets} hud={false} /></Cover>
    <div className="absolute inset-x-[5cqw] bottom-[max(4cqh,env(safe-area-inset-bottom))] flex items-center justify-between rounded-[6cqw] bg-navy/90 px-[6cqw] py-[3cqw] text-white"><b className="text-[9cqw] font-black leading-none">Ұпай: <span data-score>{g.vars.score}</span></b><span className="flex gap-[1.5cqw]">{[0, 1, 2].map((i) => <Heart key={i} className="h-[9cqw] w-[9cqw]" color="#FF5A66" fill={i < g.vars.lives ? '#FF5A66' : 'none'} strokeWidth={2.4} />)}</span></div></>
}

/* ── Сурет салу: бөліктер қарындаштың ұшынан бірінен соң бірі шығады, соңында кейіпкер секіреді ── */
const colors = ['#F0762E', '#FFF3E6', '#7A3514', '#10205C', '#3AA0F2', '#FFC93C']
function Draw({ t, sec }: VP) {
  const k = cl(t / (sec - 1.4)) * fox.length, n = Math.min(fox.length, Math.floor(k)), now = fox[n], q = ease((k - n) * 1.35), b = now && bbox(now), c = b && center(b), hop = now ? 0 : Math.abs(Math.sin((t - sec + 1.4) * 6.7)) * 46
  return <div className="absolute inset-0 grid grid-rows-[1fr_auto] bg-white pb-[max(4cqh,env(safe-area-inset-bottom))] pt-[14cqh]"><svg viewBox="150 60 390 510" className="h-full min-h-0 w-full overflow-visible"><g transform={`translate(0 ${-hop})`}><Shapes nodes={fox.slice(0, n)} prefix="d" /></g>{now && b && c && <><g transform={`translate(${c[0]} ${c[1]}) scale(${Math.max(0.02, q)}) translate(${-c[0]} ${-c[1]})`}><Shapes nodes={[now]} prefix="n" /></g><g transform={`translate(${c[0] + (b.w / 2) * q} ${c[1] + (b.h / 2) * q - 62})`}><Pencil width="62" height="62" color="#10205C" fill="#FFC93C" strokeWidth={1.6} /></g></>}</svg>
    <div className="mx-[5cqw] flex justify-between rounded-[7cqw] bg-ice p-[4cqw]">{colors.map((f) => <i key={f} className={`h-[11cqw] w-[11cqw] rounded-full border-[1.2cqw] ${now?.fill === f ? 'scale-115 border-royal' : 'border-white'}`} style={{ background: f }} />)}</div></div>
}
/* ── Қысқы әлем: фон ауысады, заттар қосылады ── */
function World({ t, sec, pic }: VP) {
  const assets = useMemo(() => toAssets(pic), [pic]), n = Math.min(3, Math.floor((t / sec) * 4))
  const doc = useMemo(() => game(['field', 'lake', 'night', 'city'][n], [...(n > 1 ? [sprite('l', 'Шам', 'lamp', -62, -40, [], 120)] : []), sprite('t', 'Шырша', 'tree', 55, -35, [], 125), ...(n > 0 ? [sprite('s', 'Аққала', 'snowman', 42, -105, [], 82)] : []), hero(-28, -100, [], 100)]), [n])
  return <Cover><Stage doc={doc} assets={assets} /></Cover>
}
/* ── Ереже: блоктар бірінен соң бірі жиналады ── */
const names = [{ id: 'hero', name: 'Кейіпкерім' }]
const rules = [On.touch('hero', B.add('score', 1), B.sound('gem'), B.if(C.is('score', '=', 5), B.win()))]
const Blocks = ({ t, sec }: VP) => <div className="absolute inset-0 bg-white px-[5cqw] pt-[24cqh]"><div style={{ width: 250, transformOrigin: '0 0', transform: 'scale(calc(90cqw / 250px))' }}><BlockView scripts={partial(rules, Math.min(5, 1 + Math.floor((t / (sec - 1.4)) * 5)))} sprites={names} /></div></div>

/* ── 3D зертхана: платформаның өз сахнасы, әрекеттер уақыт бойынша ── */
const cams = { open: [[0.7, 2.2, -5], [1.6, 18, 23.5]], wire: [[1.5, 0.6, -3.2], [0, 19, 12]], traffic: [[0, 1.6, -4.4], [1.4, 14, 20]], street: [[0.9, 0.8, -3.4], [1.4, 15.5, 19]], parking: [[2.7, 1, -4.6], [1.4, 19, 22]] } satisfies Record<Act, [[number, number, number], [number, number, number]]>
const acts: Record<Act, { id: LabId; cfg: Partial<Cfg> }> = { open: { id: 'auto', cfg: { limit: 45 } }, wire: { id: 'auto', cfg: { limit: 45 } }, traffic: { id: 'traffic', cfg: { red: 1.4, yellow: 0.6, green: 6 } }, street: { id: 'street', cfg: { dark: 45 } }, parking: { id: 'parking', cfg: { stop: 90 } } }
const wave = (t: number, d: number) => (1 - Math.cos(((t % d) / d) * 2 * Math.PI)) / 2
function Lab({ t, pic, act }: VP & { act: Act }) {
  const { id, cfg } = acts[act], lab = labs.find((l) => l.id === id)!, c = useMemo<Cfg>(() => ({ ...start, ...cfg }), [cfg]), host = useRef<HTMLDivElement>(null), api = useRef<SceneApi | null>(null), [ready, setReady] = useState(false), step = useRef(0)
  const all = useMemo(() => { const used = new Set(lab.ready.map((w) => w.to[0])); return [...lab.ready, ...lab.wires.map((w): WireSpec => { const p = w.to.find((x) => !used.has(x))!; used.add(p); return { ...w, to: [p] } })] }, [lab]), n = lab.ready.length
  useEffect(() => {
    let a: SceneApi | null = null, off = false
    void loadKit(needs(lab.id, lab.parts)).then((kit) => { if (off) return; a = createScene(kit, host.current!, lab.id, lab.parts, pic.url, false); a.aim(...cams[act], true); a.setPower(false); a.setWires(act === 'wire' ? all.slice(0, n) : all); api.current = a; setReady(true) }).catch((e) => console.warn(e))
    return () => { off = true; a?.dispose(); api.current = null }
  }, [lab, act, all, n, pic.url])
  const on = act !== 'wire', x = act === 'open' ? 90 - 80 * wave(t, 6) : act === 'street' ? 95 - 90 * wave(t, 6) : act === 'parking' ? 150 - 130 * wave(t, 6) : 90
  const env: Env = { t, press: null, count: 0, x, wait: 3 }, out = on ? output(id, c, env) : idle, look = JSON.stringify(out), [hx, hz] = heroAt(id, c, env)
  useEffect(() => { const a = api.current; if (!a) return; a.setPower(on); a.setOut(out); a.setX(x); a.setHero([hx, hz]) }, [ready, on, look, x, hx, hz]) // eslint-disable-line react-hooks/exhaustive-deps
  // Сымдар бірінен соң бірі жалғанады
  const k = act === 'wire' ? Math.min(all.length - n, Math.floor(t / 1.1)) : 0
  useEffect(() => { const a = api.current; if (!a || k <= step.current) return; step.current = k; a.setWires(all.slice(0, n + k), all[n + k - 1].id) }, [k, ready, all, n])
  return <div className="absolute inset-0 bg-[#e6ebf3]"><div ref={host} className="pointer-events-none h-full w-full" style={{ opacity: ready ? 1 : 0 }} /></div>
}
export function Visual({ shot, ...p }: VP & { shot: Shot }) {
  switch (shot.v) {
    case 'game': return <Play {...p} seed={shot.seed} />
    case 'draw': return <Draw {...p} />
    case 'world': return <World {...p} />
    case 'blocks': return <Blocks {...p} />
    case 'lab': return <Lab {...p} act={shot.act} />
  }
}
