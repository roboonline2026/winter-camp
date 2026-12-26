import type { ReactNode } from 'react'
import { At, HeroImage } from '@/components/ui'
import { Field, WinterCity } from '@/components/scenery'
import { S, Say, type SceneProps, Tag } from './index'

/** 2–4-күндердің көріністері */
const cl = (v: number) => Math.max(0, Math.min(1, v)), out = (k: number) => 1 - (1 - cl(k)) ** 3
const Hero = ({ x, y, s = 150 }: { x: number; y: number; s?: number }) => <foreignObject x={x - s / 2} y={y - s} width={s} height={s}><HeroImage className="h-full w-full" /></foreignObject>
const Arrow = ({ x1, x2, y, on = true }: { x1: number; x2: number; y: number; on?: boolean }) => <path d={`M${x1} ${y}H${x2}m-14-12l14 12-14 12`} fill="none" stroke="#1F41BC" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity={on ? 1 : 0.15} />

function World({ seg, segP, t }: SceneProps) {
  if (seg === 0) return <div className="h-full w-full overflow-hidden rounded-[inherit]"><WinterCity lit={1} className="h-full w-full" /></div>
  const white = seg === 1 ? out(segP) : seg < 4 ? 1 : seg === 4 ? 1 - out(segP) : 0
  return <S label="Қар басқан әлем"><Field lake /><At id="tree" x={120} y={420} s={240} /><At id="tree" x={690} y={430} s={280} /><rect width="800" height="450" fill="#fff" opacity={white * 0.96} />
    {seg <= 2 && Array.from({ length: 16 }, (_, i) => <path key={i} d={`M${((t * 380 + i * 130) % 1000) - 120} ${30 + i * 27}q40-14 90 0`} stroke="#9DBBEB" strokeWidth="5" fill="none" strokeLinecap="round" />)}
    {seg === 2 && [[170, 'Тау?'], [400, 'Орман?'], [630, 'Көл?']].map(([x, w]) => <Tag key={w} x={+x} y={225} text={`${w}`} c="#4A5678" />)}
    {seg >= 3 && <Hero x={400 + (seg === 5 ? Math.sin(t * 1.6) * 170 : 0)} y={400} s={170} />}{seg === 4 && <Say x={400} y={206} lines={['Әлемімді саламын!']} />}</S>
}
function Layers({ seg, segP }: SceneProps) {
  const on = (i: number) => (seg > i || seg === 0 || seg === 5 ? 1 : seg === i ? out(segP * 2) : 0), slide = seg === 0 ? (1 - Math.abs(segP * 2 - 1)) * 60 : 0
  return <S label="Фонның төрт қабаты"><rect width="800" height="450" fill="#fff" /><g opacity={on(1)}><rect width="800" height="450" fill="#BFDCFF" /><circle cx="660" cy="80" r="40" fill="#FFF3CF" /></g>
    <g opacity={on(2)} transform={`translate(${slide * 0.4} 0)`}>{[[-60, 300], [200, 330], [470, 340]].map(([x, w]) => <g key={x}><path d={`M${x} 330L${x + w / 2} 130L${x + w} 330z`} fill="#9DBBEB" /><path d={`M${x + w / 2} 130l40 54-24-6-16 16-16-16-24 6z`} fill="#fff" /></g>)}</g>
    <path opacity={on(3)} transform={`translate(${slide} 0)`} d="M-90 330Q200 270 420 322T890 306V460H-90z" fill="#EDF4FF" /><g opacity={on(4)} transform={`translate(${slide * 2} 0)`}><At id="tree" x={110} y={446} s={330} /><At id="tree" x={690} y={452} s={390} /></g>
    {seg >= 1 && seg <= 4 && <Tag x={400} y={50} text={['', '1. Аспан', '2. Алыс тау', '3. Қарлы төбе', '4. Жақын шырша'][seg]} c="#FFC93C" />}{seg === 5 && <><Tag x={170} y={50} text="Алыс" /><Arrow x1={260} x2={540} y={50} /><Tag x={630} y={50} text="Жақын" /></>}</S>
}
function AxesScene({ seg, segP }: SceneProps) {
  const k = out(segP * 1.4), p = [[60, 40], [60, 40], [0, 0], [180 * k, 0], [180 - 360 * k, 0], [0, 130 * k], [0, 130 - 260 * k], [120 * k, 60 * k]][Math.min(seg, 7)], X = 400 + p[0] * 1.25, Y = 225 - p[1] * 1.25, f = (n: number) => `${Math.round(n)}`.replace('-', '−')
  return <S label="X және Y осьтері"><rect width="800" height="450" fill="#EDF2FC" /><rect x="100" width="600" height="450" fill="#fff" />
    {[-180, -120, -60, 60, 120, 180].map((v) => <g key={v}><path d={`M${400 + v * 1.25} 0V450`} stroke="#D5DFF5" strokeWidth="2" /><text x={400 + v * 1.25} y="248" textAnchor="middle" fontSize="16" fontWeight="800" fill="#50608F">{f(v)}</text></g>)}{[-120, -60, 60, 120].map((v) => <g key={v}><path d={`M100 ${225 - v * 1.25}H700`} stroke="#D5DFF5" strokeWidth="2" /><text x="410" y={230 - v * 1.25} fontSize="16" fontWeight="800" fill="#50608F">{f(v)}</text></g>)}
    <path d="M100 225H700" stroke={[3, 4].includes(seg) ? '#C93A30' : '#1F41BC'} strokeWidth={[3, 4].includes(seg) ? 7 : 4} /><path d="M400 0V450" stroke={[5, 6].includes(seg) ? '#C93A30' : '#1F41BC'} strokeWidth={[5, 6].includes(seg) ? 7 : 4} /><text x="676" y="212" fontSize="28" fontWeight="900" fill="#1F41BC">X</text><text x="412" y="28" fontSize="28" fontWeight="900" fill="#1F41BC">Y</text>
    {seg === 7 && <><path d={`M${X} 225V${Y}H400`} fill="none" stroke="#FFC93C" strokeWidth="5" strokeDasharray="8 8" /><At id="crystal" x={550} y={192} s={86} /></>}{seg !== 7 && <circle cx={X} cy={Y} r="17" fill="#FFC93C" stroke="#10205C" strokeWidth="5" />}
    <Tag x={X > 560 ? X - 110 : X + 120} y={Math.max(30, Y - 44)} text={seg === 0 ? 'Мекенжайым қандай?' : `x: ${f(p[0])}, y: ${f(p[1])}`} /></S>
}
function Storm({ seg, segP, t }: SceneProps) {
  const cx = seg === 1 ? 900 - out(segP) * 330 : 570 + Math.sin(t * 1.5) * 70, hit = seg === 4 && segP > 0.55
  return <S label="Боран бұлты"><Field /><At id="tree" x={90} y={420} s={220} /><Hero x={260 + (seg === 2 ? Math.sin(t * 20) * 3 : 0)} y={410} s={170} />{seg >= 1 && <At id="cloud" x={hit ? 400 : cx} y={300 + Math.sin(t * 2) * 12} s={220} />}
    {seg === 2 && Array.from({ length: 5 }, (_, i) => <At key={i} id="crystal" x={520 + Math.cos(i * 1.3) * segP * 300} y={300 - Math.sin(i * 1.3) * segP * 200} s={56} rot={segP * 300} />)}{seg === 3 && <Say x={290} y={214} lines={['Ереже керек!']} />}{seg === 4 && !hit && <At id="crystal" x={360} y={400} s={76} />}
    {seg >= 4 && <><Tag x={130} y={46} text={`Ұпай: ${seg > 4 || segP > 0.3 ? 1 : 0}`} c="#14845C" /><Tag x={360} y={46} text={`Мүмкіндік: ${hit || seg > 4 ? 2 : 3}`} c="#C93A30" /></>}{seg === 5 && <g>{['Маған Кристалл тигенде', 'Ұпай санына 1 қос'].map((c, i) => <g key={c} opacity={cl(segP * 3 - i)} transform={`translate(400 ${100 + i * 54})`}><rect width="300" height="48" rx="14" fill={i ? '#0C7C70' : '#FFC93C'} /><text x="16" y="32" fontSize="21" fontWeight="800" fill={i ? '#fff' : '#10205C'}>{c}</text></g>)}</g>}</S>
}
function Variable({ seg, segP }: SceneProps) {
  const n = seg < 4 ? 0 : seg === 4 ? Math.min(3, Math.floor(segP * 4)) : 3
  return <S label="Айнымалы – аты бар қорап"><rect width="800" height="450" fill="#EDF2FC" />{seg === 0 && <text x="400" y="270" textAnchor="middle" fontSize="150" fontWeight="900" fill="#1F41BC">?</text>}
    {seg >= 1 && <g><path d="M270 180h260v190H270z" fill="#C98A55" stroke="#10205C" strokeWidth="7" /><path d="M270 180l-54-54h70l48 54M530 180l54-54h-70l-48 54" fill="#E3B386" stroke="#10205C" strokeWidth="7" strokeLinejoin="round" /><rect x="296" y="300" width="208" height="50" rx="12" fill="#fff" /><text x="400" y="335" textAnchor="middle" fontSize="29" fontWeight="900" fill="#10205C">{seg >= 3 ? 'Ұпай' : seg === 2 ? 'айнымалы' : 'аты'}</text><g transform={`translate(400 ${seg === 1 ? 90 + out(segP) * 160 : 250})`}><circle r="40" fill="#FFC93C" stroke="#10205C" strokeWidth="6" /><text y="16" textAnchor="middle" fontSize="46" fontWeight="900" fill="#10205C" key={n}>{n}</text></g></g>}
    {seg === 4 && [0, 1, 2].map((i) => n <= i && <At key={i} id="crystal" x={640 + i * 56 - cl(segP * 4 - i) * 160} y={250 + (i % 2) * 30} s={90} />)}{seg === 4 && <Tag x={160} y={250} text="+1" c="#14845C" />}{seg === 5 && <><Tag x={150} y={325} text="Аты сол" /><Tag x={150} y={250} text="Сан өзгерді" c="#14845C" /></>}</S>
}
function Chance({ seg, segP, t }: SceneProps) {
  const roll = [2, 5, 1, 6, 3, 4][Math.floor(t * 6) % 6], pips: Record<number, number[][]> = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] }
  const v = segP > 0.7 ? 4 : roll, j = Math.floor(t * 0.9), spot = seg === 2 ? [400, 320] : [130 + ((j * 197) % 540), 190 + ((j * 89) % 190)]
  if (seg < 2) return <S label="Ойын текшесі"><rect width="800" height="450" fill="#1F41BC" /><g transform={`translate(400 220) rotate(${segP < 0.7 ? t * 200 : 8})`}><rect x="-90" y="-90" width="180" height="180" rx="34" fill="#fff" />{pips[v].map(([x, y], i) => <circle key={i} cx={x * 48} cy={y * 48} r="16" fill="#10205C" />)}</g>{seg === 1 && <Tag x={400} y={400} text="Кездейсоқ сан" c="#FFC93C" />}</S>
  return <S label="Кездейсоқ орындағы кристалл"><Field /><At id="crystal" x={spot[0]} y={spot[1] + 40} s={110} />{seg === 2 && <Say x={250} y={210} lines={['Тағы сол жер…']} />}{seg >= 4 && <><path d="M70 60H730" stroke="#10205C" strokeWidth="8" strokeLinecap="round" /><circle cx={spot[0]} cy="60" r="17" fill="#FFC93C" stroke="#10205C" strokeWidth="5" /><Tag x={90} y={110} text="−200" /><Tag x={710} y={110} text="200" /></>}</S>
}
function Fair({ seg, t }: SceneProps) {
  const parts = ['Мәзір', 'Деңгей', 'Дыбыс', 'Соңы']
  return <div className="relative h-full w-full overflow-hidden rounded-[inherit]"><WinterCity lit={1} className="h-full w-full">
    <path d="M0 150Q200 210 400 150T800 150" fill="none" stroke="#10205C" strokeWidth="3" />{Array.from({ length: 15 }, (_, i) => <circle key={i} cx={28 + i * 53} cy={166 + Math.sin(i * 0.83 + 0.6) * 22} r="9" fill={['#FFC93C', '#E8483F', '#39C6F4', '#37B983'][i % 4]} opacity={0.6 + 0.4 * Math.sin(t * 4 + i)} />)}
    {seg === 1 && [['rabbit', 200], ['penguin', 330], ['snowman', 470], ['bear', 600]].map(([p, x], i) => <At key={p} id={`${p}`} x={+x} y={432 - Math.abs(Math.sin(t * 3 + i)) * 12} s={130} />)}{seg >= 2 && <Hero x={400} y={436} s={150} />}{seg === 2 && <Say x={400} y={270} lines={['Авторы – менмін!']} />}
    {(seg === 3 || seg === 4) && parts.map((p, i) => <Tag key={p} x={130 + i * 180} y={230} text={p} c={['#1F41BC', '#14845C', '#A82C86', '#C93A30'][i]} />)}{seg === 5 && <g transform="translate(400 210)"><rect x="-110" y="-58" width="220" height="130" rx="14" fill="#10205C" /><rect x="-98" y="-46" width="196" height="106" rx="8" fill="#8FD8FF" /><path d="M-16-22l44 28-44 28z" fill="#fff" /></g>}</WinterCity></div>
}
function Flow({ seg, segP }: SceneProps) {
  const at = [0, 0, 1, 2, 3, 3][seg], cards = [['Мәзір', 'Қар жинаушы', 'Бастау', '#1F41BC'], ['1-деңгей', 'Ұпай: 4', '', '#14845C'], ['2-деңгей', 'Ұпай: 9', '', '#0C7C70']]
  return <S label="Ойынның жүру жолы"><rect width="800" height="450" fill="#EDF2FC" />{cards.map(([a, b, c, col], i) => <g key={a} transform={`translate(${26 + i * 198} 130)`} opacity={i <= at ? 1 : 0.25}><rect width="164" height="170" rx="22" fill={col} stroke={at === i ? '#FFC93C' : 'none'} strokeWidth="9" /><text x="82" y="48" textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff">{a}</text><text x="82" y="86" textAnchor="middle" fontSize="18" fontWeight="750" fill="#fff">{b}</text>{c && <><rect x="26" y="108" width="112" height="42" rx="14" fill="#FFC93C" /><text x="82" y="136" textAnchor="middle" fontSize="19" fontWeight="850" fill="#10205C">{c}</text></>}</g>)}
    <Arrow x1={194} x2={220} y={215} on={at >= 1} /><Arrow x1={392} x2={418} y={215} on={at >= 2} />{[['Жеңіс!', '#C99300', 40], ['Жеңілдің', '#C93A30', 240]].map(([w, c, y], i) => <g key={w} transform={`translate(622 ${y})`} opacity={at === 3 ? (seg === 4 ? cl(segP * 3 - i) : 1) : 0.25}><rect width="160" height="150" rx="22" fill={`${c}`} /><text x="80" y="56" textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff">{w}</text>{seg === 5 && <><rect x="12" y="84" width="136" height="42" rx="14" fill="#fff" /><text x="80" y="111" textAnchor="middle" fontSize="17" fontWeight="850" fill="#10205C">Қайта ойнау</text></>}</g>)}
    {seg === 1 && <text x="400" y="380" textAnchor="middle" fontSize="25" fontWeight="800" fill="#10205C">«Кристалдарды жина, бұлттан қаш»</text>}</S>
}
function Testing({ seg, t }: SceneProps) {
  const st = ['Ойна', 'Қатені тап', 'Жазып ал', 'Біреуін түзет', 'Қайта сына'], on = [-1, 1, 2, 3, 4, Math.floor(t * 1.5) % 5][seg]
  return <S label="Ойынды сынау айналымы"><rect width="800" height="450" fill="#EDF2FC" />{st.map((w, i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return <Tag key={w} x={400 + Math.cos(a) * 262} y={225 + Math.sin(a) * 160} text={w} c={on === i ? '#FFC93C' : '#1F41BC'} /> })}<circle cx="400" cy="225" r="150" fill="none" stroke="#B9C7E8" strokeWidth="5" strokeDasharray="4 14" strokeLinecap="round" />
    <g transform={`translate(400 225) rotate(${Math.sin(t * 2) * 8})`}><circle r="58" fill="#CFE9FF" stroke="#10205C" strokeWidth="11" /><path d="M42 44l54 54" stroke="#10205C" strokeWidth="20" strokeLinecap="round" />{seg >= 1 && <g transform="scale(.8)"><ellipse rx="26" ry="18" fill="#E8483F" /><circle cx="24" r="11" fill="#10205C" /><path d="M-14-16l-8-12M0-18V-32M12-16l8-12M-14 16l-8 12M0 18v14M12 16l8 12" stroke="#10205C" strokeWidth="4" strokeLinecap="round" /></g>}</g></S>
}
function Uno({ seg, segP, t }: SceneProps) {
  const open = seg === 3 ? out((segP - 0.45) * 3) : 0, sent = seg === 3 ? cl(segP * 2.4) : 0
  return <S label="Arduino UNO батырманы сезіп, есікті ашады"><rect width="800" height="450" fill="#EDF2FC" />
    {seg === 0 && <><rect x="190" y="60" width="420" height="270" rx="26" fill="#10205C" /><rect x="212" y="82" width="376" height="226" rx="12" fill="#BFE0FF" /><path d="M340 330h120l24 60H316z" fill="#10205C" /><Hero x={400 + Math.sin(t * 1.6) * 100} y={300} s={150} /></>}
    {seg >= 1 && <g transform={`translate(400 ${seg === 1 ? 225 : 240}) scale(${seg === 1 ? 1.7 : 1})`}><path d="M-120-82h226l14 14V82h-240z" fill="#0B7A85" /><rect x="-138" y="-66" width="60" height="46" rx="4" fill="#C8D0DC" /><rect x="-128" y="34" width="50" height="34" rx="4" fill="#1C2130" /><rect x="-46" y="-80" width="82" height="13" fill="#1C2130" /><rect x="42" y="-80" width="70" height="13" fill="#1C2130" /><rect x="-10" y="67" width="118" height="13" fill="#1C2130" /><rect x="-14" y="18" width="112" height="26" rx="3" fill="#1C2130" /><text x="46" y="-14" textAnchor="middle" fontSize="34" fontWeight="900" fill="#fff">UNO</text><circle cx="90" cy="6" r="5" fill={seg === 1 && t % 1 < 0.5 ? '#1D5C3E' : '#37FF8B'} /></g>}
    {seg >= 2 && <><path d="M170 262H282M520 262H600" stroke="#FF8A1F" strokeWidth="8" /><rect x="70" y="212" width="100" height="100" rx="20" fill="#14845C" /><circle cx="120" cy={262 + (seg === 3 && segP < 0.25 ? 5 : 0)} r="29" fill="#E8483F" />
      <rect x="600" y="120" width="130" height="250" rx="8" fill="#5F3B24" /><rect x="612" y="132" width="106" height="238" fill="#FFE9B0" /><path d={`M612 132L${718 - open * 72} ${132 + open * 22}V${370 + open * 22}L612 370z`} fill="#1F41BC" />
      {seg === 3 && sent < 1 && <circle cx={sent < 0.4 ? 170 + sent * 280 : 520 + (sent - 0.4) * 130} cy="262" r="13" fill="#FFC93C" stroke="#10205C" strokeWidth="4" />}
      <Tag x={120} y={70} text="Сезеді" c={seg === 3 && segP < 0.3 ? '#FFC93C' : '#1F41BC'} /><Tag x={400} y={70} text="Шешеді" c={seg === 3 && segP >= 0.3 && segP < 0.5 ? '#FFC93C' : '#1F41BC'} /><Tag x={664} y={70} text="Орындайды" c={seg === 3 && segP >= 0.5 ? '#FFC93C' : '#1F41BC'} /></>}</S>
}
export const extra: Record<'world' | 'layers' | 'axes' | 'storm' | 'variable' | 'chance' | 'fair' | 'flow' | 'testing' | 'uno', (p: SceneProps) => ReactNode> = { world: World, layers: Layers, axes: AxesScene, storm: Storm, variable: Variable, chance: Chance, fair: Fair, flow: Flow, testing: Testing, uno: Uno }
