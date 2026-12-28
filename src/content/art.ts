import { type DNode, el, ln, poly, type Pt, rc, tr } from '@/engine/drawing/nodes'

/** Барлық сурет редактордағыдай қарапайым пішіндерден құралады, сондықтан оларды бөлшектеп көрсетуге болады. */
const C = { ink: '#10205C', snow: '#FFFFFF', ice: '#CFE3FF', blue: '#3AA0F2', royal: '#1F41BC', orange: '#FF8A1F', red: '#E8483F', brown: '#8A5A3B', green: '#1F9D6B', dgreen: '#14784F', yellow: '#FFC93C', grey: '#8FA3C4', pink: '#FFB3C1', teal: '#2EC4B6' }
const line = { stroke: C.ink, sw: 7 }
let k = 0
const name = (p: string, ns: DNode[]) => { k = 0; return ns.map((n) => ({ ...n, id: `${p}-${k++}` })) }
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] })
const eyes = (x1: number, x2: number, y: number, r = 11) => [el(x1, y, r, r * 1.15, C.ink), el(x2, y, r, r * 1.15, C.ink), el(x1 + 3, y - 4, r / 3, r / 3, '#fff'), el(x2 + 3, y - 4, r / 3, r / 3, '#fff')]

export type PartKey = 'body' | 'head' | 'limbs' | 'eyes' | 'face' | 'extra'
export interface Template { id: string; title: string; hint: string; colors: string[]; parts: Record<PartKey, DNode[]>; order: PartKey[] }
const T = (id: string, title: string, hint: string, colors: string[], parts: Record<PartKey, DNode[]>, order: PartKey[] = ['limbs', 'body', 'head', 'eyes', 'face', 'extra']): Template => ({
  id, title, hint, colors, order,
  parts: Object.fromEntries(Object.entries(parts).map(([p, ns]) => [p, name(`${id}-${p}`, ns)])) as Template['parts'],
})

export const templates: Template[] = [
  T('snowman', 'Аққала', 'Үш дөңгелектен басталады.', ['#FFFFFF', C.ice, C.orange, C.red], {
    body: [el(300, 440, 120, 112, '#FFFFFF', line), el(300, 295, 88, 82, '#FFFFFF', line)], head: [el(300, 170, 68, 66, '#FFFFFF', line)],
    limbs: [ln([[222, 290], [120, 230]], C.brown, 14), ln([[378, 290], [480, 230]], C.brown, 14)],
    eyes: eyes(276, 324, 158), face: [tr(292, 172, 60, 22, C.orange, { rot: 90 }), ln(arc(296, 190, 26, 18, 25, 155), C.ink, 6)],
    extra: [rc(225, 225, 150, 28, C.red, { round: 14 }), rc(255, 60, 90, 56, C.royal, { round: 8 }), rc(222, 104, 156, 18, C.royal, { round: 9 })] }),
  T('rabbit', 'Қоян', 'Ұзын құлақтары бар.', ['#F4F7FF', C.pink, C.blue, C.ink], {
    body: [el(300, 420, 105, 120, '#F4F7FF', line)], head: [el(300, 245, 98, 86, '#F4F7FF', line)],
    limbs: [el(250, 110, 27, 84, '#F4F7FF', { ...line, rot: -8 }), el(350, 110, 27, 84, '#F4F7FF', { ...line, rot: 8 }), el(250, 118, 11, 54, C.pink, { rot: -8 }), el(350, 118, 11, 54, C.pink, { rot: 8 }), el(240, 530, 50, 26, '#F4F7FF', line), el(360, 530, 50, 26, '#F4F7FF', line)],
    eyes: eyes(264, 336, 236, 12), face: [el(300, 268, 14, 10, C.pink), ln(arc(286, 280, 14, 12, 0, 160), C.ink, 5), ln(arc(314, 280, 14, 12, 20, 180), C.ink, 5)],
    extra: [rc(214, 318, 172, 32, C.royal, { round: 16 }), rc(330, 336, 34, 84, C.royal, { round: 12 })] }),
  T('penguin', 'Пингвин', 'Қарны ақ, арқасы қара.', ['#26356F', '#FFFFFF', C.orange, C.yellow], {
    body: [el(300, 370, 128, 168, '#26356F'), el(300, 400, 86, 128, '#FFFFFF')], head: [el(300, 190, 98, 90, '#26356F'), el(300, 208, 68, 58, '#FFFFFF')],
    limbs: [el(168, 370, 28, 94, '#26356F', { rot: 18 }), el(432, 370, 28, 94, '#26356F', { rot: -18 }), el(246, 540, 48, 20, C.orange), el(354, 540, 48, 20, C.orange)],
    eyes: eyes(272, 328, 196), face: [tr(274, 212, 52, 34, C.orange, { rot: 180 })],
    extra: [rc(212, 268, 176, 28, C.red, { round: 14 }), el(300, 104, 26, 22, C.yellow)] }),
  T('bear', 'Ақ аю', 'Үлкен әрі мейірімді.', ['#EAF3FF', '#BFD6F5', C.ink, C.teal], {
    body: [el(300, 410, 138, 130, '#EAF3FF', line)], head: [el(300, 230, 108, 92, '#EAF3FF', line)],
    limbs: [el(218, 152, 32, 32, '#EAF3FF', line), el(382, 152, 32, 32, '#EAF3FF', line), el(176, 400, 36, 70, '#EAF3FF', { ...line, rot: 20 }), el(424, 400, 36, 70, '#EAF3FF', { ...line, rot: -20 }), el(230, 530, 54, 28, '#EAF3FF', line), el(370, 530, 54, 28, '#EAF3FF', line)],
    eyes: eyes(262, 338, 216), face: [el(300, 262, 44, 32, '#FFFFFF'), el(300, 248, 18, 13, C.ink), ln(arc(300, 262, 20, 16, 20, 160), C.ink, 5)],
    extra: [rc(196, 308, 208, 32, C.teal, { round: 16 }), rc(224, 324, 36, 76, C.teal, { round: 12 })] }),
  T('fox', 'Түлкі', 'Құлағы үшбұрыш, құйрығы үлпілдек.', ['#F0762E', '#FFFFFF', C.ink, C.blue], {
    body: [el(300, 420, 98, 122, '#F0762E'), el(300, 446, 58, 88, '#FFF3E6')], head: [el(300, 240, 112, 84, '#F0762E'), el(300, 276, 70, 44, '#FFF3E6')],
    limbs: [el(434, 440, 44, 104, '#F0762E', { rot: 34 }), el(480, 376, 26, 38, '#FFF3E6', { rot: 34 }), tr(194, 104, 76, 98, '#F0762E'), tr(330, 104, 76, 98, '#F0762E'), el(250, 534, 42, 22, '#7A3514'), el(350, 534, 42, 22, '#7A3514')],
    eyes: eyes(258, 342, 230), face: [el(300, 262, 16, 12, C.ink), ln(arc(300, 270, 24, 20, 20, 160), C.ink, 5)],
    extra: [rc(214, 314, 172, 28, C.blue, { round: 14 }), rc(330, 330, 32, 74, C.blue, { round: 12 })] }),
  T('robot', 'Робот', 'Төртбұрыш пен дөңгелектен жиналады.', ['#9DB4DE', C.royal, C.yellow, C.teal], {
    body: [rc(200, 300, 200, 190, '#9DB4DE', { ...line, round: 22 }), rc(244, 344, 112, 70, '#E8F0FF', { round: 12 })], head: [rc(216, 140, 168, 134, '#9DB4DE', { ...line, round: 28 })],
    limbs: [rc(138, 320, 44, 130, C.royal, { round: 20 }), rc(418, 320, 44, 130, C.royal, { round: 20 }), rc(232, 498, 46, 56, C.royal, { round: 12 }), rc(322, 498, 46, 56, C.royal, { round: 12 })],
    eyes: [el(262, 200, 22, 22, '#FFFFFF', { stroke: C.ink, sw: 5 }), el(338, 200, 22, 22, '#FFFFFF', { stroke: C.ink, sw: 5 }), el(262, 200, 9, 9, C.ink), el(338, 200, 9, 9, C.ink)], face: [rc(268, 238, 64, 14, C.ink, { round: 7 })],
    extra: [ln([[300, 138], [300, 92]], C.ink, 8), el(300, 80, 18, 18, C.yellow), el(274, 378, 13, 13, C.red), el(326, 378, 13, 13, C.teal)] }),
  T('astronaut', 'Ғарышкер', 'Шлемі дөңгелек, скафандры ақ.', ['#FFFFFF', C.blue, C.yellow, C.ink], {
    body: [rc(204, 312, 192, 176, '#FFFFFF', { ...line, round: 56 }), rc(252, 360, 96, 56, C.blue, { round: 14 })], head: [el(300, 206, 116, 110, '#FFFFFF', line), el(300, 212, 84, 74, '#20357E')],
    limbs: [el(172, 384, 34, 76, '#FFFFFF', { ...line, rot: 16 }), el(428, 384, 34, 76, '#FFFFFF', { ...line, rot: -16 }), rc(226, 476, 60, 76, '#FFFFFF', { ...line, round: 22 }), rc(314, 476, 60, 76, '#FFFFFF', { ...line, round: 22 })],
    eyes: [el(270, 206, 11, 14, '#FFFFFF'), el(330, 206, 11, 14, '#FFFFFF')], face: [ln(arc(300, 226, 26, 20, 20, 160), '#FFFFFF', 7)],
    extra: [el(276, 388, 10, 10, C.yellow), el(324, 388, 10, 10, C.red), poly([[300, 60], [309, 82], [332, 84], [314, 99], [320, 122], [300, 109], [280, 122], [286, 99], [268, 84], [291, 82]], C.yellow)] }),
  T('own', 'Өзім ойлап табамын', 'Бос қағаз. Қиялыңа ерік бер.', [C.blue, C.orange, C.teal, C.yellow], { body: [], head: [], limbs: [], eyes: [], face: [], extra: [] }),
]
export const template = (id: string) => templates.find((t) => t.id === id)
export const wholeTemplate = (id: string): DNode[] => { const t = template(id); return t ? t.order.flatMap((p) => t.parts[p]) : [] }

export const emotions: { id: string; title: string; nodes: (cy: number, colors?: string) => DNode[] }[] = [
  { id: 'happy', title: 'Қуанышты', nodes: (y, c = C.ink) => name('em-h', [ln(arc(300, y, 34, 26, 15, 165), c, 8)]) },
  { id: 'surprised', title: 'Таңғалған', nodes: (y, c = C.ink) => name('em-s', [el(300, y + 16, 15, 19, c)]) },
  { id: 'brave', title: 'Батыл', nodes: (y, c = C.ink) => name('em-b', [ln([[274, y + 14], [326, y + 6]], c, 8), ln([[246, y - 84], [282, y - 72]], c, 8), ln([[354, y - 84], [318, y - 72]], c, 8)]) },
  { id: 'calm', title: 'Сабырлы', nodes: (y, c = C.ink) => name('em-c', [ln([[276, y + 12], [324, y + 12]], c, 8)]) },
]

const wheel = (x: number, y: number) => [el(x, y, 46, 46, C.ink), el(x, y, 18, 18, '#DCE7FB')]
export const pictures = {
  key: name('key', [el(170, 300, 90, 90, null, { stroke: C.yellow, sw: 46 }), rc(262, 278, 270, 44, C.yellow, { round: 10 }), rc(410, 310, 40, 74, C.yellow, { round: 8 }), rc(484, 310, 40, 94, C.yellow, { round: 8 })]),
  tree: name('tree', [rc(272, 470, 56, 90, C.brown, { round: 6 }), tr(130, 290, 340, 200, C.dgreen), tr(165, 180, 270, 180, C.green), tr(205, 70, 190, 160, '#37B983')]),
  house: name('house', [rc(140, 270, 320, 270, '#C98A55'), tr(95, 90, 410, 190, C.royal), rc(260, 390, 84, 150, '#6B4128', { round: 8 }), rc(172, 320, 64, 64, C.yellow, { round: 6 }), rc(366, 320, 64, 64, C.yellow, { round: 6 }), el(328, 468, 7, 7, C.yellow)]),
  car: name('car', [rc(80, 320, 440, 130, C.red, { round: 34 }), rc(170, 220, 240, 120, C.red, { round: 34 }), rc(194, 244, 88, 74, '#CFE9FF', { round: 12 }), rc(298, 244, 88, 74, '#CFE9FF', { round: 12 }), ...wheel(180, 450), ...wheel(420, 450)]),
  ball: name('ball', [el(300, 300, 190, 190, '#FFFFFF', line), poly([[300, 212], [384, 273], [352, 371], [248, 371], [216, 273]], C.royal), ln([[300, 212], [300, 112]], C.ink, 7), ln([[384, 273], [480, 242]], C.ink, 7), ln([[352, 371], [410, 452]], C.ink, 7), ln([[248, 371], [190, 452]], C.ink, 7), ln([[216, 273], [120, 242]], C.ink, 7)]),
  ship: name('ship', [tr(160, 380, 100, 120, C.red), tr(340, 380, 100, 120, C.red), tr(255, 470, 90, 100, C.yellow, { rot: 180 }), el(300, 290, 92, 210, '#E8F0FF', line), el(300, 230, 42, 42, C.blue, line), rc(236, 400, 128, 26, C.royal)]),
  crystal: name('crystal', [poly([[300, 60], [440, 230], [300, 540], [160, 230]], '#39C6F4'), poly([[300, 60], [440, 230], [300, 230]], '#8FE6FF'), poly([[300, 60], [160, 230], [300, 230]], '#C9F5FF'), poly([[300, 230], [440, 230], [300, 540]], '#1D9FD8')]),
  door: name('door', [rc(170, 90, 260, 440, '#5F3B24', { round: 14 }), rc(196, 116, 208, 414, '#B8743F', { round: 8 }), rc(222, 146, 156, 140, '#D79B62', { round: 8 }), rc(222, 320, 156, 160, '#D79B62', { round: 8 }), el(384, 316, 13, 13, C.yellow)]),
  flake: name('flake', [0, 60, 120].flatMap((a) => [rc(284, 90, 32, 420, '#FFFFFF', { rot: a, round: 16 })]).concat([el(300, 300, 48, 48, '#CFE3FF')])),
  lamp: name('lamp', [rc(286, 240, 28, 320, C.ink, { round: 8 }), rc(236, 110, 128, 140, C.yellow, { round: 20, stroke: C.ink, sw: 12 }), tr(220, 50, 160, 66, C.ink), rc(240, 540, 120, 26, C.ink, { round: 10 })]),
  mountain: name('mountain', [tr(40, 130, 380, 400, '#6D86BE'), tr(250, 220, 320, 310, '#8AA2D4'), poly([[230, 130], [290, 256], [250, 236], [226, 262], [200, 236], [170, 256]], '#FFFFFF')]),
  mitten: name('mitten', [rc(200, 180, 180, 260, C.red, { round: 84 }), el(400, 330, 40, 74, C.red, { rot: 28 }), rc(190, 420, 200, 70, '#FFFFFF', { round: 20, stroke: C.ice, sw: 8 })]),
  cloud: name('cloud', [el(190, 330, 130, 100, '#6B7FAE'), el(400, 320, 140, 110, '#6B7FAE'), el(300, 250, 140, 120, '#7F93C2'), rc(120, 330, 370, 110, '#6B7FAE', { round: 54 }), el(240, 310, 20, 26, '#fff'), el(360, 310, 20, 26, '#fff'), el(246, 316, 9, 12, C.ink), el(354, 316, 9, 12, C.ink), ln([[206, 268], [262, 288]], C.ink, 11), ln([[394, 268], [338, 288]], C.ink, 11), ln(arc(300, 400, 46, 26, 200, 340), C.ink, 10)]),
  rock: name('rock', [poly([[90, 500], [140, 300], [270, 200], [410, 230], [500, 360], [520, 500]], '#7C8DB5', line), poly([[270, 200], [410, 230], [360, 320], [240, 310]], '#A9B7D6')]),
  snowball: name('snowball', [el(300, 300, 200, 200, '#FFFFFF', { stroke: '#8FB2EC', sw: 12 }), el(240, 240, 46, 34, '#E3EEFF'), el(370, 360, 60, 44, '#E3EEFF')]),
  star: name('star', [poly(Array.from({ length: 10 }, (_, i): Pt => { const r = i % 2 ? 100 : 230, a = (i * 36 - 90) * Math.PI / 180; return [300 + r * Math.cos(a), 300 + r * Math.sin(a)] }), C.yellow, line)]),
  heart: name('heart', [el(220, 230, 100, 100, C.red), el(380, 230, 100, 100, C.red), poly([[138, 288], [300, 270], [462, 288], [300, 500]], C.red), el(196, 200, 28, 20, '#FFB3C1')]),
  gift: name('gift', [rc(120, 250, 360, 270, C.royal, { round: 14 }), rc(96, 190, 408, 86, C.blue, { round: 14 }), rc(268, 190, 64, 330, C.yellow), el(240, 150, 62, 36, C.yellow, { rot: 24 }), el(360, 150, 62, 36, C.yellow, { rot: -24 })]),
} satisfies Record<string, DNode[]>
export type PictureId = keyof typeof pictures
export const picture = (id: string): DNode[] => (pictures as Record<string, DNode[]>)[id] ?? wholeTemplate(id)
export const palette = ['#10205C', '#1F41BC', '#3AA0F2', '#8FD8FF', '#FFFFFF', '#CFDDF5', '#8FA3C4', '#4A5678', '#14784F', '#37B983', '#2EC4B6', '#FFC93C', '#FF8A1F', '#E8483F', '#FFB3C1', '#B14FD0', '#8A5A3B', '#E3B386']
