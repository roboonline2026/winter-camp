import { memo, useId } from 'react'

const pines = (y: number, seed: number, h: number, n: number) => Array.from({ length: n }, (_, i) => {
  const x = (i / (n - 1)) * 840 - 20 + ((i * seed) % 17), k = h * (0.7 + ((i * seed * 7) % 10) / 20)
  return `M${x} ${y - k}l${k * 0.3} ${k * 0.42}h-${k * 0.12}l${k * 0.2} ${k * 0.58}h-${k * 0.76}l${k * 0.2}-${k * 0.58}h-${k * 0.12}z`
}).join('')
export const Snow = memo(({ n = 34, h = 450 }: { n?: number; h?: number }) => <g className="snow" fill="#fff">
  {Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 97) % 800} cy={0} r={1.4 + (i % 4) * 0.8} opacity={0.5 + (i % 5) / 10} style={{ animationDuration: `${7 + (i % 6) * 1.6}s`, animationDelay: `-${(i * 1.37) % 12}s` }} />)}
  <rect y={h} width="0" height="0" />
</g>)

interface House { x: number; y: number; w: number; h: number; c: string; r: string; win: number }
const town: House[] = [
  { x: 92, y: 352, w: 74, h: 60, c: '#9C6B45', r: '#25408F', win: 2 }, { x: 176, y: 334, w: 62, h: 84, c: '#B98357', r: '#1F357F', win: 4 },
  { x: 250, y: 350, w: 84, h: 66, c: '#8A5A3B', r: '#2B49A3', win: 2 }, { x: 352, y: 322, w: 92, h: 98, c: '#A87650', r: '#1B2F74', win: 5 },
  { x: 460, y: 344, w: 70, h: 72, c: '#C08C60', r: '#25408F', win: 4 }, { x: 542, y: 354, w: 86, h: 60, c: '#94623F', r: '#2B49A3', win: 2 }, { x: 640, y: 338, w: 66, h: 80, c: '#B07B50', r: '#1F357F', win: 4 },
]
const windows = town.flatMap((h) => Array.from({ length: h.win }, (_, i) => {
  const cols = h.win === 2 ? 2 : 2, row = Math.floor(i / cols), single = h.win === 5 && i === 4
  return { x: h.x + (single ? h.w / 2 - 7 : 12 + (i % cols) * (h.w - 38)), y: h.y - (single ? 26 : -12) + row * 30 - (single ? 0 : 0) }
}))
export const WINDOWS = windows.length
/** Терезелер әртүрлі ретпен жанады */
const lightOrder = windows.map((_, i) => (i * 7) % windows.length)

/** Қарлыкент: оқу барысына қарай терезелері жанатын қала */
export const WinterCity = memo(function WinterCity({ lit, className, snow = true, dim = 0, children }: { lit: number; className?: string; snow?: boolean; dim?: number; children?: React.ReactNode }) {
  const id = useId().replace(/\W/g, '')
  const on = Math.round(Math.max(0, Math.min(1, lit)) * windows.length)
  return <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMax slice" className={className} role="img" aria-label={`Қарлыкент. ${windows.length} терезенің ${on}-і жанып тұр.`}>
    <defs>
      <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0C1A4D" /><stop offset="1" stopColor="#3459C4" /></linearGradient>
      <linearGradient id={`a${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2EC4B6" stopOpacity="0" /><stop offset=".5" stopColor="#58E0D0" stopOpacity=".55" /><stop offset="1" stopColor="#3AA0F2" stopOpacity="0" /></linearGradient>
      <linearGradient id={`l${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9CC3F5" /><stop offset="1" stopColor="#5E88DB" /></linearGradient>
      <radialGradient id={`g${id}`}><stop offset="0" stopColor="#FFD76A" stopOpacity=".75" /><stop offset="1" stopColor="#FFD76A" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="800" height="450" fill={`url(#s${id})`} />
    {Array.from({ length: 46 }, (_, i) => <circle key={i} className="star" style={{ animationDelay: `${(i % 7) * 0.5}s` }} cx={(i * 173) % 800} cy={(i * 61) % 200} r={i % 6 === 0 ? 1.9 : 1.1} fill="#fff" opacity=".85" />)}
    <g className="aurora"><path d="M-40 120C140 30 240 170 420 90S700 40 860 110V160C700 95 560 170 420 145S150 100 -40 180Z" fill={`url(#a${id})`} /><path d="M60 80C240 20 380 110 560 50S780 30 860 60V88C740 60 640 110 540 90S250 70 60 120Z" fill={`url(#a${id})`} opacity=".6" /></g>
    <circle cx="668" cy="76" r="27" fill="#FFF3CF" /><circle cx="657" cy="69" r="25" fill="#17297032" />
    <path d="M-20 330L90 170 150 236 250 118 350 250 430 180 540 300 640 156 760 280 830 220V450H-20Z" fill="#5673C4" />
    <path d="M250 118l44 58-22-7-18 17-17-19-24 9zM90 170l30 33-17-4-14 13-12-13-17 6zM640 156l40 50-20-6-17 15-17-17-24 11zM430 180l32 34-18-4-13 12-13-13-16 7z" fill="#EAF1FF" />
    <path d="M-20 360L120 270 240 330 400 250 560 340 700 262 830 340V450H-20Z" fill="#3C59B0" />
    <path d={pines(372, 5, 70, 34)} fill="#1B3585" /><rect y="360" width="800" height="90" fill="#1B3585" />
    <path d="M-20 392C120 362 260 384 400 376S680 366 820 388V450H-20Z" fill="#DCE8FF" />
    {town.map((h, i) => <g key={i}>
      <rect x={h.x} y={h.y} width={h.w} height={h.h} fill={h.c} /><rect x={h.x + h.w * 0.68} y={h.y} width={h.w * 0.32} height={h.h} fill="#10205C" opacity=".16" />
      <path d={`M${h.x - 10} ${h.y}L${h.x + h.w / 2} ${h.y - 46}L${h.x + h.w + 10} ${h.y}Z`} fill={h.r} />
      <path d={`M${h.x - 12} ${h.y - 1}L${h.x + h.w / 2} ${h.y - 52}L${h.x + h.w + 12} ${h.y - 1}Q${h.x + h.w - 4} ${h.y + 5} ${h.x + h.w * 0.8} ${h.y - 9}T${h.x + h.w / 2} ${h.y - 32}T${h.x + h.w * 0.22} ${h.y - 10}T${h.x - 12} ${h.y - 1}Z`} fill="#F7FAFF" />
      <rect x={h.x + h.w * 0.74} y={h.y - 48} width="11" height="24" fill="#6B4128" /><rect x={h.x + h.w * 0.74 - 2} y={h.y - 51} width="15" height="6" rx="3" fill="#fff" />
      <rect x={h.x + h.w / 2 - 8} y={h.y + h.h - 25} width="16" height="25" rx="3" fill="#4E2E1B" />
    </g>)}
    {windows.map((w, i) => { const l = lightOrder[i] < on; return <g key={i}>
      {l && <circle cx={w.x + 7} cy={w.y + 8} r="26" fill={`url(#g${id})`} />}
      <rect x={w.x} y={w.y} width="14" height="16" rx="2.5" fill={l ? '#FFD35A' : '#22346F'} stroke="#4E2E1B" strokeWidth="1.6" style={{ transition: 'fill 1s' }} /><path d={`M${w.x + 7} ${w.y}v16M${w.x} ${w.y + 8}h14`} stroke="#4E2E1B" strokeWidth="1.1" /></g> })}
    <path d="M-20 418C90 402 210 424 330 412S620 404 820 420V450H-20Z" fill="#F7FAFF" />
    <path d="M250 430C330 416 480 417 560 431S430 452 390 450 210 446 250 430Z" fill={`url(#l${id})`} opacity=".8" />
    <path d={pines(436, 11, 92, 6).replace(/M/g, 'M')} fill="#14784F" opacity="0" />
    {[[24, 440, 1.25], [64, 446, .9], [742, 444, 1.1], [782, 440, 1.4]].map(([x, y, k], i) => <g key={i} transform={`translate(${x} ${y}) scale(${k})`}><rect x="-4" y="-12" width="8" height="14" fill="#5F3B24" /><path d="M0-86l19 30H9l17 25H13l19 25H-32l19-25h-13l17-25h-10z" fill="#14784F" /><path d="M0-86l19 30q-9-5-13 1t-13-2-12 1zM-26-31q9 6 15 0t13 1 11-2 13 1l-17-25H-9zM-32-6q10 6 18 0t14 1 14-2 18 1L13-31h-26z" fill="#F7FAFF" opacity=".92" /></g>)}
    {children}
    {dim > 0 && <rect width="800" height="450" fill="#0A153F" opacity={dim} />}
    {snow && <Snow />}
  </svg>
})

/** Күндізгі қарлы алаң – сабақ көріністерінің түбі */
export function Field({ night, lake }: { night?: boolean; lake?: boolean }) {
  return <g><rect width="800" height="450" fill={night ? '#152767' : '#BFDCFF'} /><path d="M-20 300L130 130 230 230 360 100 500 250 620 150 820 300V450H-20Z" fill={night ? '#2B4596' : '#8FB2EC'} />
    <path d="M360 100l52 56-26-6-22 18-20-18-30 12zM130 130l40 42-21-4-18 14-17-15-23 10zM620 150l52 39-28-4-20 15-20-15-24 8z" fill={night ? '#C6D5F7' : '#fff'} />
    <path d="M-20 320C140 276 280 330 440 296S700 290 820 316V450H-20Z" fill={night ? '#6E8AD0' : '#DDEAFF'} /><path d="M-20 372C160 340 330 384 500 356S720 356 820 370V450H-20Z" fill={night ? '#A9BEEE' : '#fff'} />
    {lake && <ellipse cx="560" cy="404" rx="170" ry="24" fill="#9CC8F7" />}</g>
}
