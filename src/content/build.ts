import { uid } from '@/engine/game/blocks'
import type { Snap } from '@/engine/game/runtime'
import type { Background, BlockT, Cond, EdgeId, GameDoc, GBlock, GSprite, HatT, Num, Script, VarId } from '@/engine/game/types'

/** Мазмұн файлдарында ойын мен бағдарламаны қысқа жазуға арналған құралдар */
const b = (t: BlockT, p: Partial<GBlock> = {}): GBlock => ({ id: uid(), t, ...p })
export const B = {
  goto: (n: Num, m: Num) => b('goto', { n, m }), x: (n: Num) => b('x', { n }), y: (n: Num) => b('y', { n }), glide: (k: Num, n: Num, m: Num) => b('glide', { k, n, m }),
  step: (n: Num) => b('step', { n }), dir: (s: string) => b('dir', { s }), bounce: () => b('bounce'), chase: (s: string, n: Num) => b('chase', { s, n }),
  say: (s: string, n: Num = 2) => b('say', { s, n }), costume: () => b('costume'), size: (n: Num) => b('size', { n }), show: () => b('show'), hide: () => b('hide'), sound: (s: string) => b('sound', { s }),
  wait: (n: Num) => b('wait', { n }), repeat: (n: number, ...body: GBlock[]) => b('repeat', { n, body }), forever: (...body: GBlock[]) => b('forever', { body }),
  if: (c: Cond, ...body: GBlock[]) => b('if', { c, body }), ifelse: (c: Cond, body: GBlock[], alt: GBlock[]) => b('ifelse', { c, body, alt }),
  set: (s: VarId, n: Num) => b('set', { s, n }), add: (s: VarId, n: Num) => b('add', { s, n }), next: () => b('next'), win: () => b('win'), lose: () => b('lose'),
}
const h = (hat: HatT, body: GBlock[], p: Partial<Script> = {}): Script => ({ id: uid(), hat, body, ...p })
export const On = {
  start: (...x: GBlock[]) => h('start', x), key: (s: string, ...x: GBlock[]) => h('key', x, { s }), touch: (s: string, ...x: GBlock[]) => h('touch', x, { s }), click: (...x: GBlock[]) => h('click', x), level: (n: number, ...x: GBlock[]) => h('level', x, { n }),
}
export const C = { touch: (id: string): Cond => ({ t: 'touch', id }), key: (key: string): Cond => ({ t: 'key', key }), is: (v: VarId, op: '<' | '>' | '=', n: number): Cond => ({ t: 'var', v, op, n }), edge: (e: EdgeId = 'any'): Cond => ({ t: 'edge', e }) }
export const R = 'ArrowRight', L = 'ArrowLeft', U = 'ArrowUp', D = 'ArrowDown', SP = 'Space'
export const sprite = (id: string, name: string, look: string, x: number, y: number, scripts: Script[] = [], size = 100, on?: number[]): GSprite => ({ id, name, look, x, y, size, scripts, ...(on ? { on } : {}) })
export const hero = (x: number, y: number, scripts: Script[] = [], size = 100) => sprite('hero', 'Кейіпкерім', 'hero', x, y, scripts, size)
export const game = (bg: string | string[], sprites: GSprite[], p: Partial<GameDoc> = {}): GameDoc => ({ v: 1, title: 'Ойын', intro: '', menu: false, bgs: [bg].flat().map((preset): Background => ({ preset })), sprites, winText: 'Жеңіс!', loseText: 'Ойын бітті', ...p })
/** Төрт жаққа жүретін дайын бағдарлама */
export const walk = (n = 8) => [On.key(R, B.x(n)), On.key(L, B.x(-n)), On.key(U, B.y(n)), On.key(D, B.y(-n))]

/* ── Сынау нәтижесін оқу ── */
export const at = (tr: Snap[], t: number): Snap => tr[Math.min(tr.length - 1, Math.max(0, Math.round(t * 30) - 1))]
export const end = (tr: Snap[]): Snap => tr[tr.length - 1]
export const close = (a: { x: number; y: number }, x: number, y: number, r = 12) => Math.hypot(a.x - x, a.y - y) <= r
