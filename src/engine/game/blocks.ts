import type { BlockT, Cond, EdgeId, GBlock, GSprite, HatT, Num, Script, VarId } from './types'

export type Cat = 'event' | 'move' | 'look' | 'sound' | 'control' | 'data' | 'game'
export const cats: Record<Cat, { name: string; color: string; dark: string; ink: string }> = {
  event: { name: 'Оқиға', color: '#FFC93C', dark: '#d99f12', ink: '#10205C' },
  move: { name: 'Қозғалыс', color: '#1F41BC', dark: '#16308f', ink: '#fff' },
  look: { name: 'Көрініс', color: '#7446C9', dark: '#54309a', ink: '#fff' },
  sound: { name: 'Дыбыс', color: '#A82C86', dark: '#7c1c62', ink: '#fff' },
  control: { name: 'Басқару', color: '#B4501A', dark: '#833810', ink: '#fff' },
  data: { name: 'Есеп', color: '#0C7C70', dark: '#085a51', ink: '#fff' },
  game: { name: 'Ойын', color: '#C93A30', dark: '#97261e', ink: '#fff' },
}
/** Блок мәтініндегі өріс: n, m, k – сан; қалғаны – таңдау тізімі */
export type Part = string | { f: 'n' | 'm' | 'k' } | { f: 'text' | 'var' | 'dir' | 'sound' | 'sprite' | 'cond' | 'key' | 'level' | 'target' }
interface Def { cat: Cat; parts: Part[]; make: Partial<GBlock>; about: string; box?: boolean }
const n = { f: 'n' } as const, m = { f: 'm' } as const, k = { f: 'k' } as const
export const defs: Record<BlockT, Def> = {
  goto: { cat: 'move', parts: ['x:', n, 'y:', m, 'нүктесіне бар'], make: { n: 0, m: 0 }, about: 'Спрайт бірден сол нүктеге көшеді.' },
  x: { cat: 'move', parts: ['x-ке', n, 'қос'], make: { n: 10 }, about: 'Оң сан оңға, теріс сан солға жылжытады.' },
  y: { cat: 'move', parts: ['y-ке', n, 'қос'], make: { n: 10 }, about: 'Оң сан жоғары, теріс сан төмен жылжытады.' },
  glide: { cat: 'move', parts: [k, 'секундта x:', n, 'y:', m, 'нүктесіне жылжы'], make: { k: 1, n: 0, m: 0 }, about: 'Спрайт сол нүктеге біртіндеп жетеді.' },
  step: { cat: 'move', parts: ['Қараған жағыма', n, 'қадам жүр'], make: { n: 3 }, about: 'Спрайт қараған бағытына қарай жүреді.' },
  dir: { cat: 'move', parts: [{ f: 'dir' }, 'қара'], make: { s: 'right' }, about: 'Спрайттың бағытын өзгертеді.' },
  bounce: { cat: 'move', parts: ['Шетке жетсем, кері бұрыл'], make: {}, about: 'Сахна шетіне тисе, бағыты керісінше болады.' },
  chase: { cat: 'move', parts: [{ f: 'target' }, 'жаққа', n, 'қадам жүр'], make: { n: 2, s: 'hero' }, about: 'Таңдалған спрайтқа қарай жақындайды.' },
  say: { cat: 'look', parts: [{ f: 'text' }, 'деп', n, 'секунд айт'], make: { s: 'Сәлем!', n: 2 }, about: 'Спрайттың үстіне сөз көпіршігі шығады.' },
  costume: { cat: 'look', parts: ['Келесі костюмге ауыс'], make: {}, about: 'Спрайттың суретін келесісіне ауыстырады.' },
  size: { cat: 'look', parts: ['Өлшемім', n, '% болсын'], make: { n: 100 }, about: '100 – әдеттегі өлшем. 200 – екі есе үлкен.' },
  show: { cat: 'look', parts: ['Көрін'], make: {}, about: 'Жасырынған спрайт қайта көрінеді.' },
  hide: { cat: 'look', parts: ['Жасырын'], make: {}, about: 'Спрайт көрінбейді, оған ешкім тимейді.' },
  sound: { cat: 'sound', parts: [{ f: 'sound' }, 'дыбысын шығар'], make: { s: 'bell' }, about: 'Таңдалған дыбысты бір рет ойнатады.' },
  wait: { cat: 'control', parts: [n, 'секунд күт'], make: { n: 1 }, about: 'Келесі блокқа дейін кідіреді.' },
  repeat: { cat: 'control', parts: [n, 'рет қайтала'], make: { n: 4, body: [] }, box: true, about: 'Ішіндегі блоктарды берілген рет қайталайды.' },
  forever: { cat: 'control', parts: ['Үнемі қайтала'], make: { body: [] }, box: true, about: 'Ішіндегі блоктар ойын біткенше қайталанады.' },
  if: { cat: 'control', parts: ['Егер', { f: 'cond' }, 'болса'], make: { c: { t: 'edge', e: 'any' }, body: [] }, box: true, about: 'Шарт орындалса ғана ішіндегі блоктар іске қосылады.' },
  ifelse: { cat: 'control', parts: ['Егер', { f: 'cond' }, 'болса'], make: { c: { t: 'edge', e: 'any' }, body: [], alt: [] }, box: true, about: 'Шарт орындалса – бірінші, орындалмаса екінші бөлік іске қосылады.' },
  set: { cat: 'data', parts: [{ f: 'var' }, 'мәні', n, 'болсын'], make: { s: 'score', n: 0 }, about: 'Айнымалыға жаңа мән береді. Ескісі өшеді.' },
  add: { cat: 'data', parts: [{ f: 'var' }, 'санына', n, 'қос'], make: { s: 'score', n: 1 }, about: 'Айнымалыны өзгертеді. Теріс сан азайтады.' },
  next: { cat: 'game', parts: ['Келесі деңгейге өт'], make: {}, about: 'Келесі деңгей ашылады. Соңғы деңгейде жеңіс болады.' },
  win: { cat: 'game', parts: ['Жеңіс экранын көрсет'], make: {}, about: 'Ойын жеңіспен аяқталады.' },
  lose: { cat: 'game', parts: ['Ойын бітті экранын көрсет'], make: {}, about: 'Ойын жеңіліспен аяқталады.' },
}
export const hats: Record<HatT, { parts: Part[]; about: string }> = {
  start: { parts: ['Ойын басталғанда'], about: 'Ойын басталған сәтте іске қосылады.' },
  key: { parts: [{ f: 'key' }, 'пернесі басылғанда'], about: 'Перне басулы тұрса, қайта-қайта іске қосылады.' },
  touch: { parts: ['Маған', { f: 'sprite' }, 'тигенде'], about: 'Екі спрайт жанасқан сәтте бір рет іске қосылады.' },
  click: { parts: ['Мені басқанда'], about: 'Осы спрайтты тінтуірмен не саусақпен басқанда іске қосылады.' },
  level: { parts: [{ f: 'level' }, '-деңгей басталғанда'], about: 'Таңдалған деңгей ашылған сәтте іске қосылады.' },
}
export const keyNames: Record<string, string> = { ArrowRight: 'Оңға →', ArrowLeft: 'Солға ←', ArrowUp: 'Жоғары ↑', ArrowDown: 'Төмен ↓', Space: 'Бос орын' }
export const varNames: Record<VarId, string> = { score: 'Ұпай', lives: 'Мүмкіндік', time: 'Уақыт' }
export const dirNames: Record<string, string> = { right: 'Оңға', left: 'Солға', up: 'Жоғары', down: 'Төмен' }
export const soundNames: Record<string, string> = { bell: 'Қоңырау', gem: 'Кристалл', jump: 'Секіру', hit: 'Соқтығыс', win: 'Салтанат', sad: 'Мұңды' }
export const edgeNames: Record<EdgeId, string> = { any: 'кез келген', bottom: 'төменгі', top: 'жоғарғы', left: 'сол жақ', right: 'оң жақ' }

let c = 0
export const uid = () => `g${Date.now().toString(36)}${(c++).toString(36)}`
export const makeBlock = (t: BlockT): GBlock => ({ id: uid(), t, ...structuredClone(defs[t].make) })
export const makeScript = (hat: HatT, other?: string): Script => ({ id: uid(), hat, body: [], ...(hat === 'key' ? { s: 'ArrowRight' } : hat === 'touch' ? { s: other ?? 'hero' } : hat === 'level' ? { n: 2 } : {}) })

/* ── Ағашпен жұмыс. Тізім мекенжайы: 's:скрипт', 'b:блок' (ішкі), 'e:блок' (әйтпесе) ── */
export interface Slot { list: string; index: number }
const kids = (b: GBlock, f: (l: GBlock[], key: string) => GBlock[]): GBlock => ({ ...b, ...(b.body ? { body: f(b.body, `b:${b.id}`) } : {}), ...(b.alt ? { alt: f(b.alt, `e:${b.id}`) } : {}) })
const mapLists = (ss: Script[], f: (l: GBlock[], key: string) => GBlock[]): Script[] => {
  const go = (l: GBlock[], key: string): GBlock[] => f(l, key).map((b) => kids(b, go))
  return ss.map((s) => ({ ...s, body: go(s.body, `s:${s.id}`) }))
}
export const flat = (l: GBlock[]): GBlock[] => l.flatMap((b) => [b, ...flat(b.body ?? []), ...flat(b.alt ?? [])])
export const allBlocks = (ss: Script[]) => ss.flatMap((s) => flat(s.body))
export const findBlock = (ss: Script[], id: string) => allBlocks(ss).find((b) => b.id === id)
export const removeBlock = (ss: Script[], id: string) => mapLists(ss, (l) => l.filter((b) => b.id !== id))
export const insertBlock = (ss: Script[], at: Slot, b: GBlock) => {
  // Жаңа блоктың өз ішіне қайта кірмеуі үшін тек бар тізімдер қаралады
  let done = false
  return mapLists(ss, (l, key) => { if (done || key !== at.list) return l; done = true; return [...l.slice(0, at.index), b, ...l.slice(at.index)] })
}
export const patchBlock = (ss: Script[], id: string, p: Partial<GBlock>) => mapLists(ss, (l) => l.map((b) => (b.id === id ? { ...b, ...p } : b)))
export function locate(ss: Script[], id: string): Slot | null {
  let r: Slot | null = null
  mapLists(ss, (l, key) => { const i = l.findIndex((b) => b.id === id); if (i >= 0) r = { list: key, index: i }; return l })
  return r
}
/** Тізім блоктың өз ішінде ме? */
export const isInside = (b: GBlock, list: string) => flat([b]).some((k) => list === `b:${k.id}` || list === `e:${k.id}`)
export function moveBlock(ss: Script[], id: string, to: Slot): Script[] {
  const b = findBlock(ss, id), from = locate(ss, id)
  if (!b || !from || isInside(b, to.list)) return ss
  const index = from.list === to.list && from.index < to.index ? to.index - 1 : to.index
  return insertBlock(removeBlock(ss, id), { list: to.list, index }, b)
}
export const cloneBlock = (b: GBlock): GBlock => ({ ...structuredClone(b), id: uid(), ...(b.body ? { body: b.body.map(cloneBlock) } : {}), ...(b.alt ? { alt: b.alt.map(cloneBlock) } : {}) })
export const cloneScript = (s: Script): Script => ({ ...s, id: uid(), body: s.body.map(cloneBlock) })
/** Көрсетілім үшін: шешімнің алғашқы k бөлігі ғана */
export function partial(ss: Script[], k: number): Script[] {
  const go = (l: GBlock[]): GBlock[] => l.flatMap((b) => (k-- > 0 ? [{ ...b, ...(b.body ? { body: go(b.body) } : {}), ...(b.alt ? { alt: go(b.alt) } : {}) }] : []))
  return ss.flatMap((s) => (k-- > 0 ? [{ ...s, body: go(s.body) }] : []))
}
export const order = (ss: Script[]): { add: string; id: string }[] => ss.flatMap((s) => [{ add: `hat-${s.hat}`, id: s.id }, ...flat(s.body).map((b) => ({ add: b.t as string, id: b.id }))])

/* ── Мәтінге айналдыру ── */
export const numText = (v: Num | undefined) => (Array.isArray(v) ? `${v[0]}…${v[1]} кездейсоқ` : `${v ?? 0}`.replace('-', '−'))
const nameOf = (id: string | undefined, sprites: Pick<GSprite, 'id' | 'name'>[]) => sprites.find((s) => s.id === id)?.name ?? '?'
export function condText(q: Cond | undefined, sprites: Pick<GSprite, 'id' | 'name'>[]) {
  if (!q) return '?'
  return q.t === 'touch' ? `маған ${nameOf(q.id, sprites)} тиіп тұрған` : q.t === 'key' ? `${keyNames[q.key]} басулы` : q.t === 'edge' ? `${q.e === 'any' ? 'шетке' : `${edgeNames[q.e]} шетке`} жеткен` : `${varNames[q.v]} ${q.op} ${q.n}`
}
export function partText(p: Part, b: { n?: Num; m?: Num; k?: Num; s?: string; c?: Cond }, sprites: Pick<GSprite, 'id' | 'name'>[]): { text: string; field: boolean } {
  if (typeof p === 'string') return { text: p, field: false }
  const s = b.s ?? ''
  const text = p.f === 'n' || p.f === 'm' || p.f === 'k' ? numText(b[p.f]) : p.f === 'level' ? `${b.n}` : p.f === 'text' ? `«${s}»` : p.f === 'var' ? varNames[s as VarId] : p.f === 'dir' ? dirNames[s] : p.f === 'sound' ? soundNames[s] : p.f === 'key' ? keyNames[s] : p.f === 'cond' ? condText(b.c, sprites) : nameOf(s, sprites)
  return { text, field: true }
}
