import { useMemo, useRef } from 'react'
import { useApp } from '@/app/store'
import { BlockView } from '@/engine/game/BlockView'
import { dimsFor } from '@/engine/game/looks'
import { createGame, type Game, seeded } from '@/engine/game/runtime'
import { Stage } from '@/engine/game/Stage'
import { keyNames } from '@/engine/game/blocks'
import { named, useAssets } from '@/engine/game/useAssets'
import type { PlayDemo } from './types'

/** Нақты қозғалтқышпен жүретін түсіндірме: диктор тоқтаса, ойын да тоқтайды */
export function PlayScene({ seg, t, demo }: { seg: number; segP: number; t: number; demo: PlayDemo }) {
  const assets = useAssets(), dims = useMemo(() => dimsFor(assets), [assets]), calm = useApp((s) => s.settings.reducedMotion)
  const cfg = demo.segs[Math.min(seg, demo.segs.length - 1)], gi = demo.segs.slice(0, seg + 1).reduce((a, s) => s.g ?? a, 0)
  // Бірнеше сөйлем бір ойынды жалғастырады; g немесе restart кездессе, ойын басынан басталады
  const run = demo.segs.slice(0, seg + 1).reduce((a, s, i) => (i && (s.g !== undefined || s.restart) ? i : a), 0)
  const doc = useMemo(() => named(demo.games[gi], assets), [demo, gi, assets]), box = useRef<{ g: Game; run: number; t0: number; doc: unknown } | null>(null)
  if (!box.current || box.current.run !== run || box.current.doc !== doc || t < box.current.t0) box.current = { g: createGame(doc, dims, seeded(11)), run, t0: t, doc }
  const { g, t0 } = box.current, held = new Set(cfg.keys ?? [])
  for (let n = 0; g.t < t - t0 && n < 400 && g.status === 'play'; n++) g.step({ keys: held })
  const act = Object.values(g.active)
  return <div className="flex h-full w-full flex-col gap-2 overflow-hidden bg-ice p-2 sm:grid sm:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] sm:items-center sm:gap-4 sm:p-4">
    <div className="relative mx-auto aspect-[4/3] min-h-0 max-w-full flex-1 overflow-hidden rounded-[20px] sm:w-full sm:flex-none"><Stage doc={doc} game={g} assets={assets} axes={cfg.axes} label="Ойын көрінісі" />
      {g.status !== 'play' && <div className="absolute inset-0 grid place-items-center bg-navy/75 text-3xl font-extrabold text-white">{g.status === 'win' ? doc.winText : doc.loseText}</div>}
      {held.size > 0 && <div className="absolute bottom-2 right-2 flex gap-1.5">{[...held].map((k) => <kbd key={k} className={`rounded-xl border-b-4 border-[#b9c7e8] bg-white px-3 py-1.5 font-sans text-sm font-extrabold sm:text-base ${calm ? '' : 'animate-pulse'}`}>{keyNames[k]}</kbd>)}</div>}</div>
    <div className="max-h-[42%] min-w-0 overflow-hidden sm:max-h-full">{cfg.tag && <p className="mb-2 w-fit rounded-2xl bg-lamp px-3 py-1.5 text-sm font-extrabold sm:mb-4 sm:text-lg">{cfg.tag}</p>}
      <div className="grid gap-3">{demo.show.map((id) => { const s = doc.sprites.find((x) => x.id === id); return s && <div key={id}>{demo.show.length > 1 && <p className="mb-1 text-sm font-extrabold text-mute">{s.name}</p>}<BlockView small scripts={s.scripts} sprites={doc.sprites} active={act} /></div> })}</div></div>
  </div>
}
