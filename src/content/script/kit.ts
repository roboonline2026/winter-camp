import type { Cfg, LabId } from '@/engine/circuit/types'
import type { GameDoc } from '@/engine/game/types'
import { B, sprite } from '../build'
import type { Blk } from '../blocks'

/** Зертханадағы блок: op – түрі, a – жазылған мәндер, c – ішіне салынған шарттар мен сандар, in – ішкі блоктар. Оны public/scratch-editor/main.js береді */
export interface Node { op: string; a: Record<string, string>; c: Record<string, Node>; in: Node[] }
export interface Facts {
  backdrop: number; sprites: { x: number; costumes: number; stacks: Node[][] }[]
  /** Arduino зертханасының күйі (src/pages/Circuit.tsx) */
  circuit?: { lab: LabId; wires: string[]; wired: boolean; power: boolean; cfg: Cfg; done: boolean }
}
export interface Check { text: string; ok: (f: Facts) => boolean }

interface Base { id: string; title: string; minutes: number; /** Мұғалім не айтады, не істейді: балаға көрінбейді */ say: string }
export type Scene = Base & (
  | { kind: 'result'; text: string; parts: string[]; demo?: GameDoc }
  | { kind: 'theory'; points: string[]; blocks?: Blk[]; demo?: GameDoc; /** сахнада x пен y сызықтары */ axes?: boolean; code?: string; /** Arduino тақтасының суреті */ board?: boolean }
  | { kind: 'pick'; q: string; blocks?: Blk[]; code?: string; options: { text: string; why: string; ok?: boolean }[] }
  | { kind: 'sort'; q: string; bins: [string, string]; items: { text: string; bin: 0 | 1; why: string }[]; /** қате қойғандағы кеңес */ hint: string }
  | { kind: 'order'; q: string; blocks: Blk[]; why: string }
  | { kind: 'make'; step: number; todo: string[]; blocks?: Blk[]; checks: Check[]; /** Arduino жобасы */ lab?: LabId }
  | { kind: 'end'; text: string; parts: string[]; demo?: GameDoc })

const all = (n: Node[]): Node[] => n.flatMap((x) => [x, ...all(x.in)])
export const FLAG = 'event_whenflagclicked', KEY = 'event_whenkeypressed', ONBG = 'event_whenbackdropswitchesto', MOVE = 'motion_movesteps', DX = 'motion_changexby', DY = 'motion_changeyby', GOTO = 'motion_gotoxy', SAY = 'looks_sayforsecs', SHOW = 'looks_show', HIDE = 'looks_hide', BG = 'looks_switchbackdropto', REPEAT = 'control_repeat', FOREVER = 'control_forever', IF = 'control_if', SET = 'data_setvariableto', ADD = 'data_changevariableby'
export type Test = (n: Node) => boolean
export const is = (op: string, test: Test = () => true): Test => (n) => n.op === op && test(n)
/** Ішінде бәрі бар блок */
export const holds = (op: string, ...parts: Test[]): Test => (n) => n.op === op && parts.every((p) => all(n.in).some(p))
/** Бір бағдарламаның ішінде бәрі бар ма. Бағдарлама hat блогынан басталуы керек */
export const prog = (hat: Test, ...parts: Test[]) => (f: Facts) => f.sprites.some((s) => s.stacks.some((l) => !!l[0] && hat(l[0]) && parts.every((p) => all(l).some(p))))
export const flag = (...parts: Test[]) => prog(is(FLAG), ...parts)
export const both = (...t: ((f: Facts) => boolean)[]) => (f: Facts) => t.every((x) => x(f))
/** Бағдарламада a блогы b блогынан бұрын тұр */
export const before = (a: Test, b: Test) => (f: Facts) => f.sprites.some((s) => s.stacks.some((l) => { const o = all(l), i = o.findIndex(a), j = o.findIndex(b); return l[0]?.op === FLAG && i >= 0 && i < j }))
export const up = (k: string): Test => (n) => +n.a[k] > 0
export const down = (k: string): Test => (n) => +n.a[k] < 0
/** «... ге тиді ме?» шарты: тінтуір мен шет емес, спрайт таңдалған */
export const touching: Test = (n) => { const c = n.c.CONDITION; return c?.op === 'sensing_touchingobject' && !!c.a.TOUCHINGOBJECTMENU && !c.a.TOUCHINGOBJECTMENU.startsWith('_') }
/** «айнымалы = сан» шарты */
export const equals = (v: number): Test => (n) => { const c = n.c.CONDITION; return c?.op === 'operator_equals' && [c.c.OPERAND1, c.c.OPERAND2].some((x) => x?.op === 'data_variable') && [c.a.OPERAND1, c.a.OPERAND2].some((x) => x !== undefined && x.trim() !== '' && +x === v) }

/* ── Мысалдарға керек спрайттар ── */
type Scripts = Parameters<typeof sprite>[5]
export const actor = (scripts: Scripts, x = -150, y = -70, size = 100) => sprite('hero', 'Кейіпкерім', 'hero', x, y, scripts, size)
export const steps = (n: number, ...more: ReturnType<typeof B.x>[]) => B.repeat(n, B.x(10), ...more, B.wait(0.12))
