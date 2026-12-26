import type { Lesson, LessonStep } from '@/engine/lesson/types'
import { type DNode, el, group, ln, poly, type Pt, rc, tr } from '@/engine/drawing/nodes'
import { picture, pictures, wholeTemplate } from '@/content/art'

const K = '#10205C', out = { stroke: K, sw: 7 }
const mini = (id: string, ns: DNode[], x: number, y: number, w: number): DNode => { const g = group(ns); return { ...g, id, x, y, w, h: (w * g.h) / g.w } }
const wave: Pt[] = Array.from({ length: 41 }, (_, i) => { const t = i / 40; return [150 + 300 * t + 70 * Math.sin(t * 9), 470 - 330 * t] })
const g = (n: DNode): DNode => ({ ...n, fill: null, stroke: '#1F41BC', sw: 5 })
const base = { errorMessage: 'Әлі дайын емес.', reward: { xp: 10 } }
const ear = el(230, 190, 42, 120, '#F4F7FF', { ...out, id: 'ear' })
const hat = mini('hat', [rc(255, 0, 130, 90, '#1F41BC', { round: 10 }), rc(210, 80, 220, 28, '#1F41BC', { round: 14 })], 180, 116, 240)
const lampLying = mini('lamp', pictures.lamp, 220, 130, 140)
const balls = [el(300, 450, 100, 92, '#FFFFFF', { ...out, id: 'b1' }), el(300, 300, 74, 70, '#FFFFFF', { ...out, id: 'b2' }), el(300, 180, 54, 52, '#FFFFFF', { ...out, id: 'b3' })]

const steps: LessonStep[] = [
  { id: 'road', title: 'Қарындаш: бұралаң жол', narration: 't-road', highlightedElement: 'tool-pencil', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-pencil', 'undo'], seed: [mini('h1', pictures.house, 20, 440, 130), mini('h2', pictures.house, 460, 30, 130)], guide: [g(el(150, 470, 20, 20, null)), g(el(450, 140, 20, 20, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-pencil' }, { a: 'stroke', pts: wave, stroke: K, sw: 6 }, { a: 'wait', s: 0.6 }],
    validationRules: [{ rule: 'road', from: [150, 470], to: [450, 140], radius: 75 }],
    hints: ['Төменгі шеңберден баста.', 'Батырманы жібермей, жоғарғы шеңберге дейін сүйре.'], successMessage: 'Екі үй енді жолмен байланысты!' },
  { id: 'brush', title: 'Қылқалам: жіңішке мен жуан', narration: 't-brush', highlightedElement: 'tool-brush', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-brush', 'size', 'colors', 'undo'], seed: [], guide: [] },
    animationTimeline: [{ a: 'ui', target: 'tool-brush' }, { a: 'stroke', pts: wave.map(([x, y]) => [x - 60, y * 0.5 + 60] as Pt), stroke: '#3AA0F2', sw: 10 }, { a: 'ui', target: 'size' }, { a: 'stroke', pts: wave.map(([x, y]) => [x + 40, y * 0.5 + 260] as Pt), stroke: '#3AA0F2', sw: 42 }],
    validationRules: [{ rule: 'two-widths', ratio: 1.8 }], hints: ['Бірінші сызықтан кейін жуандықты өзгерт.', 'Жуандық сырғытпасы түстердің қасында тұр.'], successMessage: 'Жіңішке сызық – ұсақ бөлшекке, жуаны – үлкен жерге.' },
  { id: 'line', title: 'Сызық: үйдің шатыры', narration: 't-line', highlightedElement: 'tool-line', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-line', 'undo'], seed: [rc(170, 330, 260, 210, '#C98A55', out), rc(265, 420, 70, 120, '#6B4128')], guide: [g(el(160, 330, 14, 14, null)), g(el(300, 180, 14, 14, null)), g(el(440, 330, 14, 14, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-line' }, { a: 'stroke', pts: [[160, 330], [230, 255], [300, 180]], stroke: K, sw: 10 }, { a: 'stroke', pts: [[300, 180], [370, 255], [440, 330]], stroke: K, sw: 10 }],
    validationRules: [{ rule: 'segments', segs: [[[160, 330], [300, 180]], [[300, 180], [440, 330]]], tol: 45 }], hints: ['Сол жақ шеңберден ортаңғы шеңберге дейін сүйре.', 'Кейін ортаңғыдан оң жақтағысына.'], successMessage: 'Шатыр жабылды, үйге қар түспейді!' },
  { id: 'circle', title: 'Дөңгелек: аққаланың басы', narration: 't-circle', highlightedElement: 'tool-circle', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-circle', 'colors', 'undo'], seed: [el(300, 460, 118, 108, '#FFFFFF', out), el(300, 300, 84, 80, '#FFFFFF', out)], guide: [g(el(300, 160, 64, 64, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-circle' }, { a: 'drag', node: el(300, 160, 64, 64, '#FFFFFF', out) }, { a: 'wait', s: 0.5 }],
    validationRules: [{ rule: 'shape-at', type: 'ellipse', cx: 300, cy: 160, w: 128, h: 128, tol: 42 }], hints: ['Нүктелі шеңбердің сол жақ жоғарғы бұрышынан баста.', 'Қиғаш төмен, оңға қарай сүйре.'], successMessage: 'Аққаланың басы орнында!' },
  { id: 'gift', title: 'Тіктөртбұрыш: сыйлық', narration: 't-gift', highlightedElement: 'tool-rect', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-rect', 'colors', 'undo'], seed: [el(262, 236, 40, 24, '#E8483F', { rot: 20 }), el(338, 236, 40, 24, '#E8483F', { rot: -20 })], guide: [g(rc(170, 260, 260, 230, null)), g(rc(275, 260, 50, 230, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-rect' }, { a: 'drag', node: rc(170, 260, 260, 230, '#3AA0F2') }, { a: 'drag', node: rc(275, 260, 50, 230, '#E8483F') }],
    validationRules: [{ rule: 'shape-at', type: 'rect', cx: 300, cy: 375, w: 260, h: 230, tol: 45 }, { rule: 'shape-at', type: 'rect', cx: 300, cy: 375, w: 50, h: 230, tol: 34 }], hints: ['Алдымен үлкен қорапты сал.', 'Лента – ортадағы жіңішке тік төртбұрыш.'], successMessage: 'Сыйлық дайын! Ішінде не бар екен?' },
  { id: 'color', title: 'Түс таңдау', narration: 't-color', highlightedElement: 'tool-fill', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-fill', 'colors', 'undo'], seed: [el(300, 300, 210, 200, '#FFFFFF', out), el(230, 250, 20, 24, K), el(370, 250, 20, 24, K), tr(270, 270, 60, 130, '#DDE6F5', { ...out, id: 'nose', rot: 90 }), ln([[220, 400], [260, 428], [300, 436], [340, 428], [380, 400]], K, 9)] },
    animationTimeline: [{ a: 'ui', target: 'tool-fill' }, { a: 'ui', target: 'color-#FF8A1F' }, { a: 'tap', at: [290, 335], patch: { nose: { fill: '#FF8A1F' } } }, { a: 'wait', s: 0.6 }],
    validationRules: [{ rule: 'filled', id: 'nose', color: 'orange' }], hints: ['Сәбіздің түсін есіңе түсір.', 'Түсті таңдаған соң, мұрынның дәл ішін бас.'], successMessage: 'Мұрын сәбізге ұқсады!' },
  { id: 'fill', title: 'Шелек: тұйық пішін', narration: 't-fill', highlightedElement: 'tool-fill', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-fill', 'colors', 'undo'], seed: [
      ln([[170, 330], [170, 540]], K, 5), ln([[430, 330], [430, 540]], K, 5),
      ln(Array.from({ length: 28 }, (_, i) => { const t = -0.4 + (i / 27) * 5.2; return [170 + 95 * Math.cos(t), 220 + 110 * Math.sin(t)] as Pt }), K, 8, { id: 'open' }), el(430, 220, 95, 110, null, { stroke: K, sw: 8, id: 'balloon' })] },
    animationTimeline: [{ a: 'ui', target: 'tool-fill' }, { a: 'ui', target: 'color-#E8483F' }, { a: 'tap', at: [430, 220], patch: { balloon: { fill: '#E8483F' } } }],
    validationRules: [{ rule: 'filled', id: 'balloon' }], hints: ['Сол жақ шардың үстіңгі жағына қара: саңылау бар.', 'Оң жақ шар толық жабық.'], successMessage: 'Дұрыс! Тұйық пішіннен бояу ақпайды.' },
  { id: 'erase', title: 'Өшіргіш', narration: 't-erase', highlightedElement: 'tool-eraser', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-eraser', 'size', 'undo'], seed: [mini('house', pictures.house, 190, 260, 300), ln([[70, 120], [130, 90], [200, 130], [260, 100]], '#E8483F', 10, { id: 'extra' })] },
    animationTimeline: [{ a: 'ui', target: 'tool-eraser' }, { a: 'stroke', pts: [[70, 120], [130, 92], [200, 126], [262, 100]], stroke: '#DCE7FB', sw: 34 }, { a: 'effect', remove: 'extra' }, { a: 'effect', remove: 'demo-1' }],
    validationRules: [{ rule: 'erased', id: 'extra', keep: ['house'] }], hints: ['Өшіргішті қызыл сызықпен бойлай жүргіз.', 'Үйді байқамай өшірсең, «Қайтару» батырмасы көмектеседі.'], successMessage: 'Аспан тап-таза!' },
  { id: 'undo', title: 'Қайтару', narration: 't-undo', highlightedElement: 'undo', ...base,
    requiredAction: { kind: 'draw', ui: ['undo', 'redo'], seed: [...wholeTemplate('penguin'), el(390, 290, 92, 70, '#B14FD0', { id: 'blot' })], past: [wholeTemplate('penguin')] },
    animationTimeline: [{ a: 'ui', target: 'undo' }, { a: 'effect', remove: 'blot' }, { a: 'wait', s: 0.6 }],
    validationRules: [{ rule: 'undone', id: 'blot' }], hints: ['Жебе құралдардың жоғарғы жағында тұр.'], successMessage: 'Дақ кетті! Енді қателесуден қорықпа.' },
  { id: 'move', title: 'Жылжыту', narration: 't-move', highlightedElement: 'tool-select', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-select', 'undo'], seed: [el(300, 320, 200, 190, '#FFC93C', out), el(235, 280, 22, 28, K), el(500, 80, 22, 28, K, { id: 'eye' }), ln([[230, 390], [265, 418], [300, 426], [335, 418], [370, 390]], K, 10)], guide: [g(el(365, 280, 26, 32, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tween', id: 'eye', to: { x: 343, y: 252 } }, { a: 'wait', s: 0.4 }],
    validationRules: [{ rule: 'moved-to', id: 'eye', cx: 365, cy: 280, tol: 26 }], hints: ['Көздің үстін басып тұрып сүйре.'], successMessage: 'Екі көзі де орнында!' },
  { id: 'copy', title: 'Көшірме жасау', narration: 't-copy', highlightedElement: 'duplicate', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-select', 'duplicate', 'undo'], seed: [ear, el(300, 400, 150, 130, '#F4F7FF', out), el(245, 380, 16, 20, K), el(355, 380, 16, 20, K), el(300, 430, 18, 13, '#FFB3C1')], guide: [g(el(370, 190, 42, 120, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tap', at: [230, 170] }, { a: 'ui', target: 'duplicate' }, { a: 'effect', add: [{ ...ear, id: 'ear2', x: ear.x + 26, y: ear.y + 26 }] }, { a: 'tween', id: 'ear2', to: { x: 328, y: 70 } }],
    validationRules: [{ rule: 'copy-at', id: 'ear', cx: 370, cy: 190, tol: 34 }], hints: ['Алдымен құлақты таңда.', 'Көшірме сәл төменде пайда болады. Соны сүйре.'], successMessage: 'Екі құлақ бірдей шықты!' },
  { id: 'resize', title: 'Өлшемін өзгерту', narration: 't-resize', highlightedElement: 'tool-select', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-select', 'undo'], seed: [mini('tree', pictures.tree, 130, 150, 110)], guide: [g(rc(130, 150, 270, 388, null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tap', at: [185, 240] }, { a: 'tween', id: 'tree', grab: 'se', to: { w: 270, h: 388 } }],
    validationRules: [{ rule: 'size', id: 'tree', w: 270, tol: 45 }], hints: ['Шыршаны бір рет бассаң, тұтқалары шығады.', 'Төменгі оң жақ бұрышын тарт.'], successMessage: 'Шырша өсіп кетті!' },
  { id: 'layer', title: 'Қабаттар', narration: 't-layer', highlightedElement: 'front', ...base,
    requiredAction: { kind: 'draw', ui: ['tool-select', 'front', 'back', 'undo'], seed: [hat, el(300, 310, 160, 150, '#FFFFFF', { ...out, id: 'head' }), el(245, 290, 16, 20, K), el(355, 290, 16, 20, K), tr(282, 300, 36, 80, '#FF8A1F', { rot: 90 })] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tap', at: [300, 140] }, { a: 'ui', target: 'front' }, { a: 'effect', top: 'hat' }, { a: 'wait', s: 0.7 }],
    validationRules: [{ rule: 'above', id: 'hat', below: 'head' }], hints: ['Қалпақтың көрініп тұрған жерін бас.', 'Кейін «Алдыңғы қабат» батырмасын бас.'], successMessage: 'Қалпақ енді бастың үстінде!' },
  { id: 'clear', title: 'Мөлдір фон', narration: 't-clear', highlightedElement: 'delete', ...base,
    requiredAction: { kind: 'draw', backdrop: '#2A4BC4', ui: ['tool-select', 'delete', 'undo'], seed: [rc(70, 40, 460, 530, '#FFFFFF', { id: 'bg' }), mini('fox', picture('fox'), 160, 100, 290)] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tap', at: [100, 80] }, { a: 'ui', target: 'delete' }, { a: 'effect', remove: 'bg' }, { a: 'wait', s: 0.8 }],
    validationRules: [{ rule: 'removed', id: 'bg', keep: ['fox'] }], hints: ['Ақ төртбұрыштың бос бұрышын бас.', 'Түлкі таңдалып қалса, басқа жерді бас.'], successMessage: 'Түлкі кез келген фонға жарасады!' },
  { id: 'tree-own', title: 'Өз бетіңше: шырша', narration: 't-tree', ...base,
    requiredAction: { kind: 'draw', seed: [], ui: ['tool-triangle', 'tool-rect', 'tool-select', 'tool-fill', 'duplicate', 'front', 'back', 'delete', 'colors', 'undo', 'redo'] },
    validationRules: [{ rule: 'count-shape', type: 'triangle', min: 3 }], hints: ['Үлкен үшбұрышты төменге, кішісін жоғарыға қой.', 'Бір үшбұрышты көшіріп, кішірейтуге болады.'], successMessage: 'Шыршаңды өзің құрастырдың!', reward: { xp: 15, crystals: 1 } },
  { id: 'free', title: 'Қысқы сурет', narration: 't-free', ...base,
    requiredAction: { kind: 'draw', seed: [], ui: [] }, validationRules: [{ rule: 'colors', min: 3 }], hints: ['Үй, шырша, аққала – бәрі пішіндерден құралады.', 'Фонға үлкен төртбұрыш салып, артқы қабатқа жібер.'], successMessage: 'Бұл – сенің туындың! Ол «Жобаларым» бөліміне сақталды.', reward: { xp: 20, crystals: 2 } },
  { id: 'poly', title: 'Қосымша: көпбұрыш', narration: 't-poly', highlightedElement: 'tool-polygon', optional: true, ...base,
    requiredAction: { kind: 'draw', seed: [], ui: ['tool-polygon', 'colors', 'undo'], guide: [g(poly([[300, 90], [430, 220], [380, 480], [220, 480], [170, 220]], null))] },
    animationTimeline: [{ a: 'ui', target: 'tool-polygon' }, { a: 'tap', at: [300, 90] }, { a: 'tap', at: [430, 220] }, { a: 'tap', at: [380, 480] }, { a: 'tap', at: [220, 480] }, { a: 'tap', at: [170, 220] }, { a: 'tap', at: [300, 90], add: [poly([[300, 90], [430, 220], [380, 480], [220, 480], [170, 220]], '#39C6F4', { id: 'dp' })] }],
    validationRules: [{ rule: 'polygon', minSides: 5 }], hints: ['Бес бұрышты кезекпен бас.', 'Бірінші нүктеге қайта бассаң, пішін жабылады.'], successMessage: 'Кристалдың қыры шықты!' },
  { id: 'rotate', title: 'Қосымша: айналдыру', narration: 't-rotate', highlightedElement: 'tool-select', optional: true, ...base,
    requiredAction: { kind: 'draw', seed: [rc(60, 560, 480, 14, '#8FA3C4', { round: 7 }), { ...lampLying, rot: 90 }], ui: ['tool-select', 'undo'] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'tap', at: [400, 355] }, { a: 'tween', id: 'lamp', grab: 'rot', to: { rot: 0 } }],
    validationRules: [{ rule: 'rotated', id: 'lamp', deg: 0, tol: 12 }], hints: ['Алдымен шамды бас.', 'Тұтқаны шамның төбесі жоғары қарағанша айналдыр.'], successMessage: 'Шам тік тұр!' },
  { id: 'group', title: 'Қосымша: топтау', narration: 't-group', highlightedElement: 'group', optional: true, ...base,
    requiredAction: { kind: 'draw', seed: balls, ui: ['tool-select', 'group', 'ungroup', 'undo'] },
    animationTimeline: [{ a: 'ui', target: 'tool-select' }, { a: 'drag', node: rc(170, 100, 260, 460, null, { stroke: '#1F41BC', sw: 3, id: 'box' }) }, { a: 'ui', target: 'group' }, { a: 'effect', remove: 'box' }],
    validationRules: [{ rule: 'grouped', ids: ['b1', 'b2', 'b3'] }], hints: ['Бос жерден бастап сүйре.', 'Үш дөңгелек те таңдалуы керек.'], successMessage: 'Енді үшеуі бір нысандай қозғалады!' },
]
export const tools: Lesson = { id: 'tools', title: 'Сурет құралдары', intro: 'Он төрт жаттығу және өз суретің', steps, next: { to: '/sprite', label: 'Кейіпкерімді саламын' } }
