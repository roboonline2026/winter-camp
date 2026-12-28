import { useHero } from '@/app/store'
import { type Blk, bodyOf, HATS, type Op, type Rep, stacksOf, type Val } from '@/content/blocks'

const MOVE = '#4c97ff', LOOK = '#9966ff', CTRL = '#ffab19', EVENT = '#ffbf00', DATA = '#ff8c1a'
/** Атаулары зертханадағы блоктармен бірдей болуы керек */
const look: Record<Op, [string, string]> = {
  flag: [EVENT, '%1 басылғанда'], key: [EVENT, '%1 пернесі басылғанда'], onbg: [EVENT, 'аясы %1 ге ауысқанда'], move: [MOVE, '%1 қадамға жылжу'], dx: [MOVE, 'x мәнін %1 ге өзгерту'], dy: [MOVE, 'y-ті %1 ге өзгерту'], goto: [MOVE, 'x: %1 y: %2 бару'], glide: [MOVE, '%1 секунд бойы x: %2 y: %3ке сырғу'],
  say: [LOOK, '%2 секунд бойы %1 айту'], costume: [LOOK, 'келесі костюм'], wear: [LOOK, 'киімін %1 ге ауыстыру'], show: [LOOK, 'көрсету'], hide: [LOOK, 'жасыру'], nextbg: [LOOK, 'келесі фон'], bg: [LOOK, 'аясын %1 ге ауыстыру'], wait: [CTRL, '%1 секунд күту'], repeat: [CTRL, '%1 рет қайталау'], forever: [CTRL, 'әрқашан'], if: [CTRL, 'егер %1, онда'], stop: [CTRL, 'тоқтату барлық'],
  set: [DATA, '%2 ге %1 ді орнату'], add: [DATA, '%1 ді %2 ге өзгерту'],
}
const reps: Record<Exclude<Rep['r'], 'var'>, [string, string, boolean]> = { rand: ['#40a347', '%1 мен %2 аралығындағы кездейсоқ сан', false], eq: ['#40a347', '%1 = %2', true], touch: ['#2e8eb8', '%1 ге тиді ме?', true] }
const keys: Record<string, string> = { 'right arrow': 'оңға →', 'left arrow': 'солға ←', 'up arrow': 'жоғары ↑', 'down arrow': 'төмен ↓', space: 'бос орын' }
const Flag = () => <svg viewBox="0 0 20 20" className="h-5 w-5" role="img" aria-label="жасыл жалауша"><path d="M4 2v16" stroke="#45993d" strokeWidth="2.4" strokeLinecap="round" /><path d="M5 3c4-2 6 2 11 0v8c-5 2-7-2-11 0z" fill="#4cbf56" stroke="#45993d" /></svg>
const Text = ({ text, args }: { text: string; args: (Val | undefined)[] }) => <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">{text.split(/(%\d)/).map((p, i) => { const m = /%(\d)/.exec(p); return m ? <Slot key={i} v={args[+m[1] - 1]} /> : p.trim() && <span key={i}>{p.trim()}</span> })}</span>
function Slot({ v }: { v: Val | undefined }) {
  const hero = useHero((s) => s.hero.name.trim())
  if (v === undefined) return <Flag />
  if (typeof v !== 'object') return <span className="min-w-8 rounded-full bg-[#fff] px-2 text-center text-[15px] leading-6 text-[#575e75]">{v === 'Кейіпкерім' && hero ? hero : keys[v] ?? (typeof v === 'number' ? `${v}`.replace('-', '−') : v)}</span>
  if (v.r === 'var') return <span className="rounded-full bg-[#c95f00] px-2.5 leading-6 text-white">{v.a[0] as string}</span>
  const [bg, text, bool] = reps[v.r]
  return <span className={`px-2.5 py-0.5 text-white ${bool ? 'rounded-md' : 'rounded-full'}`} style={{ background: bg, ...(bool ? { clipPath: 'polygon(9px 0, calc(100% - 9px) 0, 100% 50%, calc(100% - 9px) 100%, 9px 100%, 0 50%)', paddingInline: 15 } : {}) }}><Text text={text} args={v.a} /></span>
}
export function OneBlock({ b }: { b: Blk }) {
  const [color, text] = look[b[0]], body = bodyOf(b), hat = HATS.has(b[0]), dark = color === CTRL || color === EVENT || color === DATA
  const face = `w-fit px-3 py-2 font-bold leading-tight ${dark ? 'text-[#2b1f05]' : 'text-white'}`, row = <Text text={text} args={b.slice(1).filter((x) => !Array.isArray(x)) as Val[]} />
  if (!body) return <div className={`${face} ${hat ? 'rounded-b-md rounded-t-[18px]' : 'rounded-md'}`} style={{ background: color }}>{row}</div>
  return <div className="w-fit rounded-md" style={{ background: color }}><div className={face}>{row}</div><div className="ml-4 min-h-8 rounded-l-md bg-white py-0.5 pl-0.5"><Blocks list={body} /></div><div className="h-4 w-28" /></div>
}
export const Blocks = ({ list }: { list: Blk[] }) => <div className="grid justify-items-start gap-4">{stacksOf(list).map((l, k) => <div key={k} className="grid justify-items-start gap-0.5">{l.map((b, i) => <OneBlock key={i} b={b} />)}</div>)}</div>
