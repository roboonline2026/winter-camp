import type { Assets, BlockT, GameDoc, GBlock, GSprite, HatT, Script } from '@/engine/game/types'
import { allBlocks } from '@/engine/game/blocks'
import { dimsFor } from '@/engine/game/looks'
import { type Dims, simulate, type Snap } from '@/engine/game/runtime'
import { B, C, D, game, hero, L, On, R, sprite, U, walk } from './build'

/** Күн сайын бала бір ойынды өсіреді. Тапсырмалар бағдарламаның жазылуына емес, не істейтініне қарайды. */
export interface Facts { doc: GameDoc; dims: Dims; assets: Assets; flags: string[] }
export interface Mission { id: string; text: string; how: string[]; example?: { on: string; scripts: () => Script[] }; test: (f: Facts) => boolean }

const heroOf = (d: GameDoc) => d.sprites.find((s) => s.look === 'hero')
const others = (d: GameDoc) => d.sprites.filter((s) => s.look !== 'hero')
const blocks = (d: GameDoc) => d.sprites.flatMap((s) => allBlocks(s.scripts))
const inside = (b: GBlock, t: BlockT) => allBlocks([{ id: '', hat: 'start', body: b.body ?? [] }]).some((x) => x.t === t)
const top = (n: GBlock['n']) => (Array.isArray(n) ? Math.max(...n) : n ?? 0), low = (n: GBlock['n']) => (Array.isArray(n) ? Math.min(...n) : n ?? 0)
/** Ұпайға немесе санға қарап экран ашатын шарт бар ма */
const ends = (d: GameDoc, v: string, t: BlockT[]) => blocks(d).some((b) => (b.t === 'if' || b.t === 'ifelse') && b.c?.t === 'var' && b.c.v === v && t.some((x) => inside(b, x)))
const hits = (s: GSprite, h: GSprite | undefined, ok: (b: GBlock) => boolean) => s.scripts.some((x) => x.hat === 'touch' && x.s === h?.id && allBlocks([x]).some(ok)) || !!h?.scripts.some((x) => x.hat === 'touch' && x.s === s.id && allBlocks([x]).some(ok))
/** Бір секунд перне басылғандағы орын мен басылмағандағы орынның айырмасы */
const drift = ({ doc, dims }: Facts, key: string) => {
  const h = heroOf(doc); if (!h) return { x: 0, y: 0 }
  // Тек кейіпкер қалады: кедергі мен деңгей ауысуы пернелер тексерісін бұзбайды
  const alone = { ...doc, sprites: [{ ...h, on: undefined, x: 0, y: 0, scripts: h.scripts.filter((s) => s.hat === 'key') }] }
  const s = simulate(alone, dims, { until: 0.7, keys: [[0, 0.7, key]] }).at(-1)!.s[h.id]
  return { x: s.x, y: s.y }
}
const moves = (tr: Snap[], id: string) => tr.some((s) => Math.hypot(s.s[id].x - tr[0].s[id].x, s.s[id].y - tr[0].s[id].y) > 12)
const idle = ({ doc, dims }: Facts, ok: (s: GSprite) => boolean) => { const list = others(doc).filter(ok); if (!list.length) return false; const tr = simulate({ ...doc, sprites: doc.sprites.map((s) => ({ ...s, on: undefined, scripts: s.scripts.map((x) => ({ ...x, body: calm(x.body) })) })) }, dims, { until: 4 }); return list.some((s) => moves(tr, s.id)) }
/** Қозғалысты тексергенде ойын ерте бітіп қалмауы керек */
const calm = (l: GBlock[]): GBlock[] => l.filter((b) => !['win', 'lose', 'next'].includes(b.t)).map((b) => ({ ...b, ...(b.body ? { body: calm(b.body) } : {}), ...(b.alt ? { alt: calm(b.alt) } : {}) }))
const gives = (b: GBlock) => b.t === 'add' && b.s === 'score' && top(b.n) > 0
const hurts = (b: GBlock) => b.t === 'add' && b.s === 'lives' && low(b.n) < 0

const fly = () => On.start(B.forever(B.step(3), B.bounce()))
export const missions: Record<number, Mission[]> = {
  2: [
    { id: 'bg', text: 'Фон – өзің салған әлем', how: ['«Фон» бөлімін аш та, «Менің фондарым» қатарынан таңда.', 'Әлі салмаған болсаң, «Жаңа фон салу» батырмасын бас.'], test: ({ doc }) => doc.bgs.some((b) => !!b.nodes?.length) },
    { id: 'start', text: 'Кейіпкер ойынды өз орнынан бастайды', how: ['Кейіпкерді таңда. «Ойын басталғанда» блогына «нүктесіне бар» блогын қос.', 'Орнын білу үшін «Тор» батырмасын қос: сахнада сандар шығады.'], example: { on: 'hero', scripts: () => [On.start(B.goto(-160, -90))] }, test: ({ doc }) => !!heroOf(doc)?.scripts.some((s) => s.hat === 'start' && allBlocks([s]).some((b) => b.t === 'goto')) },
    { id: 'keys', text: 'Төрт перне төрт жаққа жүргізеді', how: ['Кейіпкерге төрт «пернесі басылғанда» блогын қос.', 'Оңға мен солға үшін x, жоғары мен төмен үшін y өзгереді. Минусты ұмытпа.'], example: { on: 'hero', scripts: () => walk(8) }, test: (f) => drift(f, R).x > 10 && drift(f, L).x < -10 && drift(f, U).y > 10 && drift(f, D).y < -10 },
    { id: 'anim', text: 'Жүргенде екі костюм алмасады', how: ['Екінші костюмді «Костюм салу» бетінде саласың.', 'Содан кейін перне бағдарламаларына «Келесі костюмге ауыс» блогын қос.'], example: { on: 'hero', scripts: () => [On.key(R, B.x(8), B.costume(), B.wait(0.08))] }, test: ({ doc, assets }) => !!assets.hero?.walk && !!heroOf(doc) && allBlocks(heroOf(doc)!.scripts).some((b) => b.t === 'costume') },
    { id: 'alive', text: 'Тағы бір зат өздігінен қозғалады', how: ['«Спрайт қосу» батырмасымен бұлт, көлік немесе қоян қос.', 'Оған «Үнемі қайтала» ішінде қозғалыс блогын бер.'], example: { on: 'x', scripts: () => [fly()] }, test: (f) => idle(f, () => true) },
    { id: 'hello', text: 'Біреу сәлемдеседі', how: ['Кез келген спрайтқа «деп 2 секунд айт» блогын қос та, сөзін өзгерт.'], example: { on: 'hero', scripts: () => [On.start(B.say('Менің әлеміме қош келдің!', 2))] }, test: ({ doc }) => blocks(doc).some((b) => b.t === 'say' && !!b.s?.trim()) },
  ],
  3: [
    { id: 'gem', text: 'Кристалл ұпай қосады', how: ['Кристалл спрайтын қос.', 'Оған «Маған … тигенде» оқиғасын, астына «Ұпай санына 1 қос» блогын бер.'], example: { on: 'gem', scripts: () => [On.touch('hero', B.add('score', 1), B.sound('gem'), B.goto([-200, 200], [-120, 120]))] }, test: ({ doc }) => others(doc).some((s) => hits(s, heroOf(doc), gives)) },
    { id: 'random', text: 'Кристалл кездейсоқ жерден шығады', how: ['Ұпайдан кейін «нүктесіне бар» блогын қос.', 'Екі санның да жанындағы текшені бас. Аралығы: x −200…200, y −120…120.'], test: ({ doc }) => blocks(doc).some((b) => (b.t === 'goto' || b.t === 'glide') && (Array.isArray(b.n) || Array.isArray(b.m))) },
    { id: 'reset', text: 'Ойын басында ұпай 0, мүмкіндік 3', how: ['Кейіпкердің «Ойын басталғанда» бағдарламасына екі «болсын» блогын қос.'], example: { on: 'hero', scripts: () => [On.start(B.set('score', 0), B.set('lives', 3))] }, test: ({ doc }) => ['score', 'lives'].every((v) => doc.sprites.some((s) => s.scripts.some((x) => x.hat === 'start' && allBlocks([x]).some((b) => b.t === 'set' && b.s === v && (v === 'score' || top(b.n) > 0))))) },
    { id: 'enemy', text: 'Қозғалатын кедергі мүмкіндікті азайтады', how: ['Боран бұлтын немесе қар домалағын қос.', 'Бірінші бағдарлама оны қозғалтады, екіншісі тигенде мүмкіндікке −1 қосады.'], example: { on: 'cloud', scripts: () => [fly(), On.touch('hero', B.add('lives', -1), B.sound('hit'))] }, test: (f) => idle(f, (s) => hits(s, heroOf(f.doc), hurts)) },
    { id: 'lose', text: 'Мүмкіндік бітсе, ойын аяқталады', how: ['«Үнемі қайтала» ішіне «Егер … болса» блогын сал.', 'Шарт түрі – «сан»: Мүмкіндік < 1. Ішінде «Ойын бітті экранын көрсет».'], example: { on: 'hero', scripts: () => [On.start(B.forever(B.if(C.is('lives', '<', 1), B.lose())))] }, test: ({ doc }) => ends(doc, 'lives', ['lose']) },
    { id: 'win', text: 'Ұпай жетсе, жеңіс болады', how: ['Жеңіліс шартына ұқсас: Ұпай > 9 болса, «Жеңіс экранын көрсет».', 'Санды өзің таңда: тым оңай да, тым қиын да болмасын.'], example: { on: 'hero', scripts: () => [On.start(B.forever(B.if(C.is('score', '>', 9), B.win())))] }, test: ({ doc }) => ends(doc, 'score', ['win', 'next']) },
  ],
  4: [
    { id: 'menu', text: 'Мәзірде ойынның аты мен нұсқауы бар', how: ['«Ойын» бөлімін аш.', 'Атын жаз, нұсқауға қалай басқаратынын және мақсатын қос.'], test: ({ doc }) => doc.menu && doc.title.trim().length > 1 && doc.title.trim() !== 'Менің ойыным' && doc.intro.trim().length > 11 },
    { id: 'levels', text: 'Екінші деңгей бар және оған өтуге болады', how: ['«Фон» бөлімінде «Деңгей қосу» батырмасын бас та, басқа фон таңда.', 'Ұпай шартындағы «Жеңіс» орнына «Келесі деңгейге өт» қой. Соңғы деңгейде ол жеңісті өзі ашады.'], example: { on: 'hero', scripts: () => [On.start(B.forever(B.if(C.is('score', '>', 4), B.set('score', 0), B.next())))] }, test: ({ doc }) => doc.bgs.length > 1 && blocks(doc).some((b) => b.t === 'next') },
    { id: 'timer', text: 'Таймер санап тұрады', how: ['Кейіпкерге жаңа «Ойын басталғанда» блогын қос.', '«Уақыт мәні 60 болсын», кейін «Үнемі қайтала»: 1 секунд күт, Уақытқа −1 қос, Уақыт < 1 болса – ойын бітті.'], example: { on: 'hero', scripts: () => [On.start(B.set('time', 60), B.forever(B.wait(1), B.add('time', -1), B.if(C.is('time', '<', 1), B.lose())))] }, test: ({ doc, dims }) => { const d = { ...doc, sprites: doc.sprites.map((s) => ({ ...s, scripts: s.scripts.map((x) => ({ ...x, body: calm(x.body) })) })) }, tr = simulate(d, dims, { until: 4.2 }), a = tr[2]?.vars.time ?? 0, z = tr.at(-1)!.vars.time; return a >= 5 && a - z >= 1 && a - z <= 9 } },
    { id: 'sound', text: 'Кемінде екі түрлі дыбыс бар', how: ['Кристалға бір дыбыс, кедергіге басқа дыбыс қос.', 'Жақсы оқиғаға – жоғары, жаманына – төмен дыбыс лайық.'], test: ({ doc }) => new Set(blocks(doc).filter((b) => b.t === 'sound').map((b) => b.s)).size > 1 },
    { id: 'ends', text: 'Жеңіс те, жеңіліс те бар', how: ['«Ойын бітті» шарты (мүмкіндік не уақыт) және жеңіс шарты (ұпай) керек.', '«Ойын» бөлімінде екі экранның да сөзін өзің жаз.'], test: ({ doc }) => blocks(doc).some((b) => b.t === 'lose') && blocks(doc).some((b) => b.t === 'win' || b.t === 'next') },
    { id: 'tested', text: 'Ойынды өзің басынан аяғына дейін жеңдің', how: ['«Толық экранда ойнау» батырмасын бас та, жеңіске жет.', 'Жеңе алмасаң, ойын тым қиын болғаны: сандарды сәл жеңілдет.'], test: ({ flags }) => flags.includes('won') },
    { id: 'shown', text: 'Ойыныңды біреуге көрсеттің', how: ['«Файл етіп жүктеу» батырмасын бас. Ол файлды кез келген компьютерде ашуға болады.', 'Немесе досыңды шақырып, толық экранда ойнат.'], test: ({ flags }) => flags.includes('shown') },
  ],
}
export const checkMissions = (day: number, f: Facts) => (missions[day] ?? []).map((m) => { try { return m.test(f) } catch { return false } })
export const factsOf = (doc: GameDoc, assets: Assets, flags: string[]): Facts => ({ doc, assets, flags, dims: dimsFor(assets) })

const base: BlockT[] = ['goto', 'x', 'y', 'glide', 'step', 'dir', 'bounce', 'say', 'costume', 'size', 'show', 'hide', 'sound', 'wait', 'repeat', 'forever']
const rules: BlockT[] = [...base.slice(0, 7), 'chase', ...base.slice(7), 'if', 'ifelse', 'set', 'add', 'win', 'lose']
/** Палитра күн сайын кеңейеді; 0 – еркін режим */
export const paletteFor = (day: number): BlockT[] => (day === 2 ? base : day === 3 ? rules : [...rules.slice(0, -2), 'next', 'win', 'lose'])
export const hatsFor = (day: number): HatT[] => (day === 2 ? ['start', 'key', 'click'] : day === 3 ? ['start', 'key', 'touch', 'click'] : ['start', 'level', 'key', 'touch', 'click'])

/** Алдыңғы күнді өткізіп алған балаға бос орын емес, жұмыс істейтін бастапқы ойын беріледі */
export function starter(day: number): GameDoc {
  const doc = (sprites: GSprite[]): GameDoc => ({ ...game('field', sprites), title: 'Менің ойыным' })
  if (day <= 2) return doc([hero(0, -60)])
  if (day === 3) return doc([hero(-160, -80, walk())])
  return doc([hero(-160, -80, [...walk(), On.start(B.set('score', 0), B.set('lives', 3)), On.start(B.forever(B.if(C.is('score', '>', 9), B.win()), B.if(C.is('lives', '<', 1), B.lose())))]),
    sprite('gem', 'Кристалл', 'crystal', 80, 0, [On.touch('hero', B.add('score', 1), B.goto([-200, 200], [-120, 120]))], 55), sprite('cloud', 'Боран бұлты', 'cloud', 0, 100, [fly(), On.touch('hero', B.add('lives', -1))], 70)])
}
