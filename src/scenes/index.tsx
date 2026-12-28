import type { ReactNode } from 'react'
import type { SceneId } from '@/engine/lesson/types'
import { type DNode, nodeSvg } from '@/engine/drawing/nodes'
import { pictures, picture, wholeTemplate } from '@/content/art'
import { At, Shapes } from '@/components/ui'
import { Field, WinterCity } from '@/components/scenery'

/** Көрініс – диктор сағатының таза функциясы: seg – сөйлем нөмірі, segP – сол сөйлемнің 0..1 барысы. */
export interface SceneProps { seg: number; segP: number; t: number }
import { extra } from './days'
const ease = (x: number) => 1 - (1 - x) ** 3
const S = ({ children, label }: { children: ReactNode; label: string }) => <svg viewBox="0 0 800 450" className="h-full w-full" preserveAspectRatio="xMidYMid meet" role="img" aria-label={label}>{children}</svg>
const Tag = ({ x, y, text, on = true, c = '#1F41BC' }: { x: number; y: number; text: string; on?: boolean; c?: string }) => {
  const w = text.length * 13.5 + 34
  return <g opacity={on ? 1 : 0} style={{ transition: 'opacity .3s' }}><rect x={x - w / 2} y={y - 21} width={w} height="42" rx="21" fill={c} /><text x={x} y={y + 8} textAnchor="middle" fontSize="23" fontWeight="800" fill={c === '#FFC93C' || c === '#fff' ? '#10205C' : '#fff'}>{text}</text></g>
}
const Say = ({ x, y, lines, c = '#fff' }: { x: number; y: number; lines: string[]; c?: string }) => {
  const w = Math.max(...lines.map((l) => l.length)) * 12.4 + 36, h = lines.length * 29 + 24
  return <g><path d={`M${x - 12} ${y - 2}l12 22 14-22z`} fill={c} /><rect x={x - w / 2} y={y - h} width={w} height={h} rx="18" fill={c} />{lines.map((l, i) => <text key={i} x={x} y={y - h + 35 + i * 29} textAnchor="middle" fontSize="22" fontWeight="750" fill="#10205C">{l}</text>)}</g>
}
const Robot = ({ x, y, s = 190, rot = 0, flip }: { x: number; y: number; s?: number; rot?: number; flip?: boolean }) => <At id="robot" x={x} y={y} s={s} rot={rot} flip={flip} />
const hop = (t: number, h = 26) => -Math.abs(Math.sin(t * 3.2)) * h
const smooth = (a: number, b: number, k: number) => a + (b - a) * ease(Math.max(0, Math.min(1, k)))

function Story({ seg, segP, t }: SceneProps) {
  const lit = seg < 2 ? 1 : seg === 2 ? 1 - segP * 0.35 : seg === 3 ? 0.65 - segP * 0.6 : seg === 4 ? 0.05 : 0.05 + segP * 0.25
  return <div className="relative h-full w-full overflow-hidden rounded-[inherit]"><WinterCity lit={lit} className="h-full w-full" dim={seg === 3 || seg === 4 ? 0.22 : 0}>
    {seg === 1 && [150, 390, 580].map((x, i) => <g key={x} opacity={0.6 + 0.4 * Math.sin(t * 3 + i)}><At id="crystal" x={x} y={230 + Math.sin(t * 2 + i) * 6} s={70} /></g>)}
    {seg === 2 && Array.from({ length: 6 }, (_, i) => <At key={i} id="crystal" x={330 + (i - 2) * 30 + segP * 520 * Math.cos(i * 1.1 - 2.6)} y={290 + segP * 330 * Math.sin(i * 1.1 - 2.6)} s={52} rot={segP * 360} />)}
    {seg === 2 && Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${((t * 420 + i * 130) % 1000) - 120} ${40 + i * 27}q40-14 90 0`} stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".7" />)}
    {seg === 4 && <text x="400" y="190" textAnchor="middle" fontSize="150" fontWeight="900" fill="#FFC93C">?</text>}
    {seg >= 5 && <g opacity={segP * 2}><g fill="none" stroke="#fff" strokeWidth="6" strokeDasharray="5 14" strokeLinecap="round"><circle cx="400" cy="170" r="44" /><path d="M352 330q-6-108 48-108t48 108z" /></g><path d="M470 118l58 66-14 24-26-2z" fill="#FFC93C" stroke="#10205C" strokeWidth="5" /></g>}
  </WinterCity></div>
}
function Parts({ seg, segP, t }: SceneProps) {
  const on = (i: number) => seg >= i
  return <S label="Сахна, фон, спрайт және команда"><rect width="800" height="450" rx="24" fill="#EDF2FC" />
    <g transform="translate(130 36) scale(.675 .72)"><clipPath id="pc"><rect width="800" height="450" rx="26" /></clipPath>
      <g clipPath="url(#pc)">{on(2) ? <Field /> : <rect width="800" height="450" fill={on(1) ? '#fff' : '#dfe8fa'} />}
        {on(4) && <><At id="rabbit" x={250 + (on(5) ? Math.sin(t) * 120 : 0)} y={400 + (on(5) ? hop(t) : 0)} s={190} /><At id="crystal" x={590} y={360 + Math.sin(t * 2) * 8} s={120} /></>}</g>
      <rect width="800" height="450" rx="26" fill="none" stroke={seg === 1 ? '#FFC93C' : '#1F41BC'} strokeWidth={seg === 1 ? 14 : 7} /></g>
    <Tag x={400} y={62} text="Сахна" on={seg === 1} c="#FFC93C" /><Tag x={400} y={120} text="Фон" on={seg === 2 || seg === 3} />
    <Tag x={300} y={180} text="Спрайт" on={seg === 4} c="#14845C" /><Tag x={530} y={180} text="Спрайт" on={seg === 4} c="#14845C" />
    {on(5) && <g>{['Алға жүр', 'Секір', on(6) ? 'Кристалды ал' : ''].filter(Boolean).map((c, i) => <g key={c} transform={`translate(${170 + i * 158} ${382})`} opacity={seg > 5 ? 1 : Math.min(1, segP * 3 - i)}><rect width="150" height="46" rx="13" fill={['#1F41BC', '#14845C', '#7446C9'][i]} /><text x="75" y="30" fontSize="18.5" fontWeight="800" textAnchor="middle" fill="#fff">{c}</text></g>)}</g>}
  </S>
}
function Rules({ seg, segP }: SceneProps) {
  const x = seg === 1 ? smooth(140, 390, segP) : seg === 2 ? (segP < 0.6 ? smooth(140, 520, segP / 0.6) : 140) : seg === 3 ? smooth(140, 690, segP) : 140
  const got = seg === 1 && segP > 0.75 ? 1 : seg === 3 ? (segP > 0.8 ? 3 : segP > 0.3 ? 2 : 1) : 0
  return <S label="Ойын ережелері"><Field />
    {seg !== 3 && <At id="crystal" x={400} y={398} s={got ? 0.01 : 86} />}{seg === 3 && [400, 540, 690].map((c) => x < c - 24 && <At key={c} id="crystal" x={c} y={398} s={86} />)}
    {seg === 2 && <path d="M520 402l22-62 44-16 42 30 14 48z" fill="#6B7FAE" stroke="#4A5678" strokeWidth="5" />}
    <At id="rabbit" x={x} y={404} s={150} rot={seg === 2 && segP > 0.5 && segP < 0.62 ? -28 : 0} />
    <g transform="translate(610 24)"><rect width="166" height="56" rx="20" fill="#10205C" /><text x="83" y="38" textAnchor="middle" fontSize="27" fontWeight="850" fill="#fff">Ұпай: {got}</text></g>
    {seg === 1 && got > 0 && <text x="400" y={300 - segP * 30} textAnchor="middle" fontSize="52" fontWeight="900" fill="#14845C">+1</text>}
    {seg === 3 && got === 3 && <Tag x={400} y={130} text="Жеңіс!" c="#FFC93C" />}{seg === 4 && <Say x={210} y={250} lines={['Ережесіз не істеймін?']} />}
  </S>
}
function SpriteBg({ seg, t }: SceneProps) {
  const j = seg >= 5 ? hop(t, 74) : 0
  return <S label="Фондағы шырша мен спрайт шырша"><Field /><At id="tree" x={210} y={402} s={230} /><ellipse cx="590" cy="402" rx={64 + j / 3} ry="11" fill="#10205C" opacity=".15" /><At id="tree" x={590} y={402 + j} s={230} />
    {seg >= 4 && <rect x="474" y={136 + j} width="232" height="272" rx="16" fill="none" stroke="#FFC93C" strokeWidth="6" strokeDasharray="14 10" />}
    <Tag x={210} y={62} text="Фонның бөлігі" on={seg >= 2} c="#4A5678" /><Tag x={590} y={62} text="Спрайт" on={seg >= 4} c="#14845C" />
    {seg === 3 && <Say x={210} y={146} lines={['Секір!']} />}{seg === 3 && <text x="330" y="250" fontSize="54" fontWeight="900" fill="#C93A30">✕</text>}
    {seg === 5 && <Say x={420} y={226} lines={['Секір!']} />}
  </S>
}
/** Пингвиннің екі костюмі: аяқтары кезектесіп көтеріледі */
export function Penguin({ costume, x, y, s }: { costume: 0 | 1; x: number; y: number; s: number }) {
  const ns = wholeTemplate('penguin').map((n) => (n.id === 'penguin-limbs-2' ? { ...n, y: n.y - (costume ? 0 : 34) } : n.id === 'penguin-limbs-3' ? { ...n, y: n.y - (costume ? 34 : 0) } : n))
  return <g transform={`translate(${x} ${y}) rotate(${costume ? 5 : -5}) scale(${s / 600}) translate(-300 -560)`}><Shapes nodes={ns} /></g>
}
function Costumes({ seg, t }: SceneProps) {
  const c = (Math.floor(t * 4) % 2) as 0 | 1
  return <S label="Пингвиннің екі костюмі"><Field />
    {seg < 4 ? <>{[0, 1].map((i) => <g key={i} opacity={seg === 0 && i ? 0.0 : 1}><rect x={150 + i * 270} y="70" width="230" height="280" rx="24" fill="#fff" opacity=".9" stroke={seg === 2 ? '#FFC93C' : '#D5DFF5'} strokeWidth="6" /><Penguin costume={i as 0 | 1} x={265 + i * 270} y={325} s={240} /><Tag x={265 + i * 270} y={386} text={`${i + 1}-костюм`} on={seg >= 3} /></g>)}</> : <Penguin costume={c} x={((t * 90) % 900) - 50} y={404} s={230} />}
  </S>
}
const gem = ['...ab...', '..aabb..', '.aaabbb.', 'aaaabbbb', '.bbbccc.', '..bbcc..', '...bc...', '........']
const gemC: Record<string, string> = { a: '#8FE6FF', b: '#39C6F4', c: '#1D9FD8' }
export function PixelGem({ x, y, cell, gap = 0 }: { x: number; y: number; cell: number; gap?: number }) {
  return <g>{gem.flatMap((r, j) => [...r].map((c, i) => <rect key={`${i}${j}`} x={x + i * cell} y={y + j * cell} width={cell - gap} height={cell - gap} fill={gemC[c] ?? '#D5E4FC'} />))}</g>
}
function PixelZoom({ seg, segP }: SceneProps) {
  const k = seg === 0 ? 0 : seg === 1 ? segP * 0.4 : seg === 2 ? 0.4 + segP * 0.6 : 1, cell = 10 + k * 40
  return <S label="Кристалл суреті үлкейіп, пиксельдері көрінеді"><rect width="800" height="450" fill="#D5E4FC" rx="24" />
    <PixelGem x={400 - cell * 4} y={225 - cell * 4} cell={cell} gap={seg >= 3 ? 2.5 : -0.4} />
    {seg >= 4 && <><rect x={400 - 50 + 1} y={225 - 50} width="48" height="48" fill="none" stroke="#FFC93C" strokeWidth="7" /><path d="M398 200H600" stroke="#10205C" strokeWidth="4" /><Tag x={676} y={200} text="1 пиксель" /></>}
    <circle cx="96" cy="358" r="38" fill="#fff" stroke="#10205C" strokeWidth="9" opacity={seg < 3 ? 1 : 0.25} /><path d="M124 386l34 34" stroke="#10205C" strokeWidth="13" strokeLinecap="round" opacity={seg < 3 ? 1 : 0.25} /><text x="96" y="370" textAnchor="middle" fontSize="32" fontWeight="900" fill="#1F41BC">+</text>
  </S>
}
function PixelWorld({ seg, t }: SceneProps) {
  const on = (i: number) => (seg === i || seg === 0 ? 1 : 0.35)
  return <S label="Телефон, экран, ойын және жарық таблосы"><rect width="800" height="450" rx="24" fill="#EDF2FC" />
    <g opacity={on(1)}><rect x="50" y="90" width="130" height="250" rx="22" fill="#10205C" /><svg x="60" y="106" width="110" height="212" viewBox="250 60 230 440" preserveAspectRatio="xMidYMid slice"><Field /><At id="house" x={365} y={400} s={190} /></svg></g>
    <g opacity={on(2)}><rect x="215" y="110" width="230" height="160" rx="14" fill="#10205C" /><svg x="226" y="121" width="208" height="138" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice"><Field night /><At id="tree" x={300} y={410} s={250} /><At id="snowman" x={510} y={410} s={200} /></svg><path d="M310 270h40l12 48h-64z" fill="#4A5678" /><rect x="272" y="316" width="116" height="14" rx="7" fill="#10205C" /></g>
    <g opacity={on(3)}><rect x="480" y="110" width="120" height="196" rx="18" fill="#E8483F" /><rect x="494" y="126" width="92" height="92" rx="6" fill="#D5E4FC" /><PixelGem x={500} y={132} cell={10} gap={0.6} /><path d="M512 252h24M524 240v24" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><circle cx="566" cy="252" r="10" fill="#FFC93C" /></g>
    <g opacity={on(4)}><rect x="630" y="110" width="130" height="130" rx="12" fill="#0B1331" />{Array.from({ length: 64 }, (_, i) => { const x = i % 8, y = Math.floor(i / 8), heart = [0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000, 0][y] & (128 >> x); return <circle key={i} cx={644 + x * 14.6} cy={124 + y * 14.6} r="5.4" fill={heart && Math.sin(t * 3) > -0.6 ? '#FF6257' : '#27335F'} /> })}</g>
    {['Фото', 'Экран', 'Ойын', 'Жарық таблосы'].map((s, i) => <text key={s} x={[115, 330, 540, 695][i]} y="392" textAnchor="middle" fontSize="22" fontWeight="800" fill="#10205C" opacity={on(i + 1)}>{s}</text>)}
  </S>
}
/** Суретті пішіндерге бөлшектеу: k=0 – жиналған, k=1 – шашыраған */
export function Exploded({ nodes, k }: { nodes: DNode[]; k: number }) {
  return <>{nodes.map((n, i) => { const a = (i / nodes.length) * 6.283 - 1.2, cx = n.x + n.w / 2 - 300, cy = n.y + n.h / 2 - 300; return <g key={n.id} transform={`translate(${k * (Math.cos(a) * 150 + cx * 0.5)} ${k * (Math.sin(a) * 110 + cy * 0.3)})`} dangerouslySetInnerHTML={{ __html: nodeSvg(n, 'x') }} /> })}</>
}
function ShapesScene({ seg, segP }: SceneProps) {
  const id = ['robot', 'robot', 'snowman', 'house', 'tree', 'rabbit', 'car'][seg] ?? 'car'
  const k = seg === 0 ? 0 : segP < 0.35 ? ease(segP / 0.35) : segP < 0.6 ? 1 : 1 - ease((segP - 0.6) / 0.4)
  return <S label="Сурет пішіндерге бөлініп, қайта жиналады"><rect width="800" height="450" rx="24" fill="#CFE0FB" /><g transform="translate(400 226) scale(.66) translate(-300 -310)"><Exploded nodes={picture(id)} k={seg === 0 ? 0 : k} /></g></S>
}
function Warm({ seg, t }: SceneProps) {
  const sw = (cs: string[], x: number, y: number, on: boolean) => cs.map((c, i) => <circle key={c} cx={x + i * 84} cy={y + (on ? Math.sin(t * 2.4 + i) * 7 : 0)} r="35" fill={c} opacity={on ? 1 : 0.4} />)
  return <S label="Жылы және суық түстер"><rect width="400" height="450" fill="#FFE9D2" /><rect x="400" width="400" height="450" fill="#D6E8FF" />
    <path d="M200 330q-70-20-56-96 10-46 44-78-2 34 18 44 2-60 50-92-4 58 34 98 30 100-90 124z" fill="#FF8A1F" /><path d="M206 326q-40-14-30-58 8-28 30-44 0 26 16 34 6-20 20-32 24 78-36 100z" fill="#FFC93C" />
    <g transform="translate(600 210) scale(.36) translate(-300 -300)" fill="#3AA0F2"><Shapes nodes={pictures.flake.map((n) => ({ ...n, fill: '#3AA0F2' }))} /></g>
    {sw(['#E8483F', '#FFC93C', '#FF8A1F'], 116, 392, seg === 1 || seg === 2 || seg === 0)}{sw(['#1F41BC', '#8FD8FF', '#6A5AE0'], 516, 392, seg === 3 || seg === 4 || seg === 0)}
    <Tag x={200} y={48} text="Жылы" on={seg >= 2} c="#D9562B" /><Tag x={600} y={48} text="Суық" on={seg >= 4} />
    {seg >= 5 && <g><rect x="230" y="76" width="340" height="280" rx="26" fill="#fff" stroke="#D5DFF5" strokeWidth="5" /><At id="bear" x={400} y={344} s={250} /><rect x="355" y="210" width="90" height="19" rx="9" fill="#E8483F" /><rect x="368" y="214" width="19" height="42" rx="7" fill="#C93A30" /></g>}
  </S>
}
const Bunny = ({ x, y, s, fill, line = fill }: { x: number; y: number; s: number; fill: string; line?: string }) => <g transform={`translate(${x} ${y}) scale(${s / 600}) translate(-300 -560)`}><Shapes nodes={wholeTemplate('rabbit').filter((n) => !n.id.includes('extra')).map((n) => (n.fill === '#F4F7FF' ? { ...n, fill, stroke: line, sw: 5 } : n))} /></g>
export { Bunny }
function Contrast({ seg, t }: SceneProps) {
  return <S label="Ақ қоян ақ және қара көк фонда"><rect width="400" height="450" fill="#F7FAFF" /><rect x="400" width="400" height="450" fill="#10205C" />
    <Bunny x={200} y={390} s={330} fill="#F9FBFF" line="#EFF4FF" /><g opacity={seg >= 2 ? 1 : 0.12} style={{ transition: 'opacity .5s' }}><Bunny x={600} y={390 + (seg === 2 ? hop(t, 12) : 0)} s={330} fill="#F9FBFF" /></g>
    <Tag x={200} y={50} text="Көрінбейді" on={seg >= 1} c="#C93A30" /><Tag x={600} y={50} text="Анық көрінеді" on={seg >= 2} c="#14845C" /><Tag x={400} y={420} text="Контраст – ашық пен күңгірттің айырмасы" on={seg >= 3} c="#FFC93C" /></S>
}
function MainColor({ seg }: SceneProps) {
  return <S label="Түлкінің басты және қосымша түсі"><rect width="800" height="450" rx="24" fill="#DCE8FF" /><At id="fox" x={250} y={424} s={430} />
    {[['#F0762E', 'Басты түс', 190, seg !== 2 && seg !== 4], ['#3AA0F2', 'Қосымша түс', 74, seg === 2 || seg >= 4 || seg === 0]].map(([c, n, h, on], i) => <g key={i} opacity={on ? 1 : 0.3} style={{ transition: 'opacity .3s' }}><rect x={500 + i * 130} y={330 - (h as number)} width="96" height={h as number} rx="16" fill={c as string} /><text x={548 + i * 130} y="366" textAnchor="middle" fontSize="19" fontWeight="800" fill="#10205C">{n}</text></g>)}
    {seg === 5 && ['#E8483F', '#B14FD0', '#37B983', '#FFC93C', '#2EC4B6', '#FFB3C1'].map((c, i) => <circle key={c} cx={150 + i * 40} cy={90 + (i % 2) * 30} r="25" fill={c} />)}</S>
}
function Command({ seg, segP, t }: SceneProps) {
  const x = seg === 0 ? 180 : seg === 1 ? smooth(180, 330, segP * 1.6) : 330
  return <S label="Робот командаларды орындайды"><Field night /><ellipse cx="600" cy="270" rx="150" ry="140" fill="#FFD76A" opacity={seg >= 3 ? 0.35 : 0} /><At id="lamp" x={600} y={410} s={270} o={seg >= 3 ? 1 : 0.55} />
    <Robot x={x} y={412 + (seg === 1 && segP < 0.6 ? hop(t * 2, 8) : 0)} s={250} flip={seg === 2 && segP > 0.4} />
    {seg > 0 && seg < 4 && <Say x={x} y={156} lines={[['', 'Алға жүр!', 'Бұрыл!', 'Шамды жақ!'][seg]]} />}{seg === 4 && <Tag x={330} y={90} text="Бір команда – бір әрекет" c="#FFC93C" />}</S>
}
export const Brush = ({ x, y, paste, rot = 0 }: { x: number; y: number; paste?: boolean; rot?: number }) => <g transform={`translate(${x} ${y}) rotate(${rot})`}><rect x="-20" y="-9" width="190" height="18" rx="9" fill="#1F41BC" /><rect x="-20" y="-31" width="66" height="24" rx="5" fill="#CFE3FF" />{paste && <path d="M-18-31q8-20 20-10t20-4 22 14z" fill="#2EC4B6" />}</g>
function Literal({ seg, t }: SceneProps) {
  return <S label="Робот пастасыз тіс тазалап тұр"><rect width="800" height="450" rx="24" fill="#DCE8FF" /><path d="M0 330h800v120H0z" fill="#BED3F7" /><Robot x={290} y={430} s={390} />
    {seg >= 2 && <Brush x={300 + Math.sin(t * 9) * (seg >= 4 ? 16 : 8)} y={214} />}
    <g transform="translate(610 330)" opacity={seg >= 3 ? 1 : 0.4}><rect x="-70" y="-42" width="120" height="44" rx="12" fill="#2EC4B6" /><rect x="50" y="-34" width="24" height="28" rx="5" fill="#10205C" /><text x="-10" y="-12" textAnchor="middle" fontSize="21" fontWeight="850" fill="#fff">паста</text>{seg === 3 && <text x="-10" y="-70" textAnchor="middle" fontSize="58" fontWeight="900" fill="#C93A30">?</text>}</g>
    {seg === 1 && <Say x={470} y={130} lines={['Нақты команда күтемін']} />}{seg >= 4 && <Say x={540} y={150} lines={seg === 4 ? ['Щётка құрғақ…'] : ['Бір команда', 'жетіспеді']} />}</S>
}
export const Boot = ({ x, y, sock, boot }: { x: number; y: number; sock: 0 | 1 | 2; boot: boolean }) => {
  const s = <path d="M-26-120h52v70l54 26q8 24-14 24h-92z" fill="#E8483F" stroke="#A92E27" strokeWidth="4" />, b = <path d="M-34-96h68v48l62 24q12 28-14 30h-116z" fill="#6B4128" stroke="#3F2414" strokeWidth="5" />
  return <g transform={`translate(${x} ${y})`}>{sock === 1 && s}{boot && b}{sock === 2 && <g transform="scale(1.24)">{s}</g>}</g>
}
function Order({ seg, segP }: SceneProps) {
  const bad = seg >= 2 && seg < 4
  return <S label="Шұлық пен етік киюдің реті"><rect width="800" height="450" rx="24" fill="#DCE8FF" />
    <g transform="translate(150 60)">{(bad ? ['Етік ки', 'Шұлық ки'] : ['Шұлық ки', 'Етік ки']).map((c, i) => <g key={c} transform={`translate(0 ${i * 74})`}><rect width="250" height="60" rx="16" fill={(i === 0) !== bad ? '#E8483F' : '#6B4128'} /><text x="125" y="39" textAnchor="middle" fontSize="25" fontWeight="850" fill="#fff">{i + 1}. {c}</text></g>)}</g>
    <Boot x={560} y={330} sock={seg === 0 ? 0 : bad ? (segP > 0.4 || seg === 3 ? 2 : 0) : 1} boot={seg === 0 ? false : bad || segP > 0.4 || seg === 4} />
    <rect x="440" y="336" width="250" height="12" rx="6" fill="#9DB4DE" />{seg === 0 && <Tag x={560} y={230} text="Мақсат: дайын болу" />}
    {seg === 3 && <Tag x={560} y={394} text="Ой! Шұлық сыртында" c="#C93A30" />}{seg === 1 && segP > 0.5 && <Tag x={560} y={394} text="Дұрыс!" c="#14845C" />}{seg === 4 && <Tag x={400} y={410} text="Рет өзгерсе, нәтиже өзгереді" c="#FFC93C" />}</S>
}
export function Stairs({ n, at, y0 = 400, w = 74, h = 40, x0 = 110, robot = true }: { n: number; at: number; y0?: number; w?: number; h?: number; x0?: number; robot?: boolean }) {
  const i = Math.min(at, n + 1), f = i % 1, b = Math.floor(i), x = x0 + i * w, y = y0 - (b + (f > 0.25 ? 1 : f * 4)) * h
  return <g>{Array.from({ length: n }, (_, k) => <g key={k}><rect x={x0 + w * (k + 0.5)} y={y0 - (k + 1) * h} width={w * (n - k) + 90} height={(k + 1) * h + 60} fill={k % 2 ? '#C5D7F8' : '#DCE8FF'} /><path d={`M${x0 + w * (k + 0.5)} ${y0 - (k + 1) * h}h${w + 4}`} stroke="#fff" strokeWidth="9" strokeLinecap="round" /></g>)}{robot && <Robot x={x} y={Math.max(y, y0 - n * h) - Math.sin(f * 3.14) * 12} s={130} />}</g>
}
export function Garland({ on, y = 0 }: { on: boolean; y?: number }) {
  const c = ['#E8483F', '#FFC93C', '#37B983', '#3AA0F2']
  return <g transform={`translate(0 ${y})`}><path d="M40 70Q220 190 400 90T760 70" fill="none" stroke="#10205C" strokeWidth="5" />{Array.from({ length: 13 }, (_, i) => { const u = i / 12, x = 40 + u * 720, yy = 70 + (u < 0.5 ? 66 * Math.sin(u * 6.283) : -4 * Math.sin((u - 0.5) * 6.283)) + 14; return <g key={i}>{on && <circle cx={x} cy={yy + 13} r="28" fill={c[i % 4]} opacity=".3" />}<ellipse cx={x} cy={yy + 13} rx="11" ry="16" fill={on ? c[i % 4] : '#8FA3C4'} /></g> })}</g>
}
function Loop({ seg, segP, t }: SceneProps) {
  return <S label="Баспалдақ пен гирляндадағы қайталау"><rect width="800" height="450" rx="24" fill={seg === 5 ? '#152767' : '#A9C8F5'} />
    {seg < 5 ? <><Stairs n={6} at={seg === 0 ? 0 : seg >= 3 ? 6 * segP : seg - 1 + segP} />{seg < 3 ? ['Көтер', 'Бас', 'Көтер', 'Бас', 'Көтер', 'Бас'].slice(0, seg * 2 + 1).map((c, i) => <g key={i} transform={`translate(${30} ${28 + i * 40})`}><rect width="118" height="34" rx="10" fill={i % 2 ? '#14845C' : '#1F41BC'} /><text x="59" y="24" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{c}</text></g>)
      : <g transform="translate(30 30)"><path d="M0 14q0-14 14-14h186q14 0 14 14v26H28v84h186v26q0 14-14 14H14q-14 0-14-14z" fill="#7446C9" /><text x="18" y="29" fontSize="21" fontWeight="850" fill="#fff">Қайтала 6 рет</text>{['Көтер', 'Бас'].map((c, i) => <g key={c} transform={`translate(34 ${44 + i * 39})`}><rect width="130" height="35" rx="10" fill={i ? '#14845C' : '#1F41BC'} /><text x="65" y="25" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{c}</text></g>)}</g>}</>
      : <><Garland on={Math.floor(t * 2) % 2 === 0} y={90} /><Tag x={400} y={330} text={Math.floor(t * 2) % 2 === 0 ? 'Жан' : 'Сөн'} c="#FFC93C" /></>}
    {seg === 4 && <Tag x={250} y={262} text="Бұл – цикл" c="#FFC93C" />}</S>
}
function Debug({ seg, segP, t }: SceneProps) {
  const fixed = seg >= 5, x = seg === 3 ? smooth(150, 390, segP) : fixed ? smooth(150, 640, segP) : seg === 4 ? 390 : 150
  return <S label="Бағдарламаның қатесін тауып түзету"><Field /><At id="house" x={680} y={404} s={210} /><path d="M430 408l22-54 40-12 34 26 12 40z" fill="#6B7FAE" stroke="#4A5678" strokeWidth="5" />
    <Robot x={x} y={408 + (fixed ? -Math.sin(Math.min(1, Math.max(0, (segP - 0.25) / 0.45)) * 3.14) * 110 : 0)} s={170} />
    {['Алға жүр', fixed ? 'Секір' : 'Алға жүр', 'Алға жүр'].map((c, i) => { const bug = i === 1 && (seg === 1 || seg === 4); return <g key={i} transform={`translate(40 ${36 + i * 56})`}><rect width="180" height="48" rx="13" fill={fixed && i === 1 ? '#14845C' : '#1F41BC'} stroke={bug ? '#FFC93C' : 'none'} strokeWidth="7" /><text x="90" y="32" textAnchor="middle" fontSize="21" fontWeight="800" fill="#fff">{c}</text></g> })}
    {(seg === 1 || seg === 4) && <g transform={`translate(262 ${116 + Math.sin(t * 4) * 5})`}><ellipse rx="26" ry="18" fill="#E8483F" /><circle cx="24" r="11" fill="#10205C" /><path d="M-14-16l-8-12M0-18V-32M12-16l8-12M-14 16l-8 12M0 18v14M12 16l8 12" stroke="#10205C" strokeWidth="4" strokeLinecap="round" /></g>}
    {seg >= 2 && <Tag x={490} y={62} text={['', '', 'Жөндеу', '1. Іске қос', '2. Қатені тап', '3. Түзет те, сына'][seg]} c="#FFC93C" />}</S>
}
export const scenes: Record<SceneId, (p: SceneProps) => ReactNode> = {
  story: Story, parts: Parts, rules: Rules, 'sprite-bg': SpriteBg, costumes: Costumes, 'pixel-zoom': PixelZoom, 'pixel-world': PixelWorld, shapes: ShapesScene, warm: Warm,
  contrast: Contrast, 'main-color': MainColor, command: Command, literal: Literal, order: Order, loop: Loop, debug: Debug, ...extra,
}
export { Tag, Say, Robot, S }
