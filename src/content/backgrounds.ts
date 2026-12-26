import { type DNode, el, poly, type Pt, rc, tr } from '@/engine/drawing/nodes'

/** Фон 600×600 қағазда салынады, бірақ сахнаға ортаңғы 600×450 бөлігі (y 75…525) ғана шығады. */
export const FRAME = { x: 0, y: 75, w: 600, h: 450 }
let k = 0
const nm = (p: string, ns: DNode[]) => { k = 0; return ns.map((n) => ({ ...n, id: `${p}-${k++}` })) }
const hill = (y: number, a: number, fill: string, shift = 0): DNode => poly([[-10, 610], ...Array.from({ length: 21 }, (_, i): Pt => [-10 + i * 31, y + Math.sin(i * 0.55 + shift) * a]), [610, 610]], fill)
const peak = (x: number, y: number, w: number, h: number, c: string): DNode[] => [tr(x, y, w, h, c), poly([[x + w / 2, y], [x + w * 0.62, y + h * 0.24], [x + w * 0.54, y + h * 0.2], [x + w / 2, y + h * 0.28], [x + w * 0.44, y + h * 0.2], [x + w * 0.38, y + h * 0.24]], '#FFFFFF')]
const pine = (x: number, y: number, s: number, c = '#14784F'): DNode[] => [rc(x - s * 0.07, y - s * 0.16, s * 0.14, s * 0.18, '#6B4128'), tr(x - s * 0.36, y - s * 0.56, s * 0.72, s * 0.42, c), tr(x - s * 0.29, y - s * 0.8, s * 0.58, s * 0.4, c), tr(x - s * 0.2, y - s, s * 0.4, s * 0.34, c)]
const dots = (n: number, c: string, r = 3, h = 230): DNode[] => Array.from({ length: n }, (_, i) => el((i * 173) % 600, 90 + ((i * 97) % h), r + (i % 3), r + (i % 3), c))

export const backgrounds: { id: string; title: string; nodes: DNode[] }[] = [
  { id: 'field', title: 'Қарлы алаң', nodes: nm('bf', [rc(0, 0, 600, 600, '#BFDCFF'), el(490, 150, 38, 38, '#FFF3CF'), ...peak(-40, 190, 300, 260, '#8FB2EC'), ...peak(300, 160, 340, 290, '#7FA4E4'), hill(400, 16, '#DDEAFF'), hill(450, 12, '#FFFFFF', 2)]) },
  { id: 'forest', title: 'Шыршалы орман', nodes: nm('bo', [rc(0, 0, 600, 600, '#CBE3FF'), hill(330, 18, '#A9C6EE'), ...pine(60, 390, 150, '#4F9C86'), ...pine(190, 380, 130, '#4F9C86'), ...pine(420, 385, 140, '#4F9C86'), ...pine(550, 392, 160, '#4F9C86'), hill(396, 12, '#EDF4FF', 1), ...pine(20, 470, 210), ...pine(585, 474, 220), hill(462, 9, '#FFFFFF', 3)]) },
  { id: 'night', title: 'Жұлдызды түн', nodes: nm('bn', [rc(0, 0, 600, 600, '#14225F'), ...dots(26, '#FFFFFF', 2), el(110, 150, 34, 34, '#FFF3CF'), ...peak(60, 210, 260, 240, '#2F4A9E'), ...peak(300, 180, 320, 280, '#28418F'), hill(410, 14, '#6E8AD0', 1), hill(456, 10, '#A9BEEE', 2)]) },
  { id: 'lake', title: 'Мұзды көл', nodes: nm('bl', [rc(0, 0, 600, 600, '#D6EAFF'), ...peak(-60, 170, 280, 230, '#9DBBEB'), ...peak(160, 140, 300, 260, '#8CADE6'), ...peak(400, 180, 280, 220, '#9DBBEB'), hill(380, 8, '#FFFFFF'), el(300, 470, 330, 70, '#8CC7F5'), el(210, 452, 70, 9, '#CFEAFF'), el(410, 486, 90, 10, '#CFEAFF')]) },
  { id: 'city', title: 'Қарлыкент', nodes: nm('bc', [rc(0, 0, 600, 600, '#22367F'), ...dots(16, '#FFFFFF', 2, 150), ...[[20, 300, 110, '#9C6B45'], [150, 250, 100, '#B98357'], [270, 290, 130, '#8A5A3B'], [420, 240, 110, '#A87650'], [540, 300, 100, '#94623F']].flatMap(([x, y, w, c]) => [rc(+x, +y, +w, 420 - +y, `${c}`), tr(+x - 12, +y - 66, +w + 24, 70, '#F3F7FF'), rc(+x + 16, +y + 24, 24, 28, '#FFD35A'), rc(+x + +w - 40, +y + 24, 24, 28, '#FFD35A')]), hill(416, 8, '#DCE8FF'), hill(462, 7, '#FFFFFF', 2)]) },
  { id: 'cave', title: 'Кристалл үңгірі', nodes: nm('bv', [rc(0, 0, 600, 600, '#2B2A6B'), poly([[0, 60], [600, 60], [600, 150], [540, 230], [490, 140], [420, 200], [360, 130], [280, 210], [210, 135], [130, 220], [70, 140], [0, 210]], '#1B1B4B'), ...[[60, 440, 60], [160, 450, 40], [470, 446, 50], [560, 440, 70]].map(([x, y, s]) => poly([[x, y - s * 1.7], [x + s * 0.5, y - s * 0.5], [x + s * 0.3, y + 10], [x - s * 0.3, y + 10], [x - s * 0.5, y - s * 0.5]], '#58D2F5')), hill(446, 9, '#4F4FA8', 1), hill(484, 6, '#6D6CC8', 2)]) },
]
export const bgNodes = (b?: { preset?: string; nodes?: DNode[] }): DNode[] => b?.nodes ?? backgrounds.find((x) => x.id === b?.preset)?.nodes ?? backgrounds[0].nodes
