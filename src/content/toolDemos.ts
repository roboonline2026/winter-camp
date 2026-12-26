import type { DemoAction } from '@/engine/drawing/demo'
import { type DNode, el, group, poly, type Pt, rc, tr } from '@/engine/drawing/nodes'
import { pictures } from './art'

export interface ToolDemo { id: string; title: string; text: string; seed: DNode[]; actions: DemoAction[] }
const K = '#10205C', o = { stroke: K, sw: 7 }
const wave: Pt[] = Array.from({ length: 30 }, (_, i) => [100 + i * 14, 300 + 90 * Math.sin(i / 4)])
const ball = el(200, 300, 90, 90, '#3AA0F2', { ...o, id: 'a' }), box = rc(290, 220, 190, 190, '#FFC93C', { ...o, id: 'b' })
const tree = { ...group(pictures.tree), id: 'a', x: 180, y: 180, w: 180, h: 260 }
const ui = (target: string): DemoAction => ({ a: 'ui', target })
export const toolDemos: ToolDemo[] = [
  { id: 'select', title: 'Таңдау және жылжыту', text: 'Нысанды басып тұрып сүйре. Қызыл сызық пайда болса, ол басқа нысанмен түзуленді.', seed: [ball, box], actions: [ui('tool-select'), { a: 'tween', id: 'a', to: { x: 60, y: 90 } }] },
  { id: 'resize', title: 'Өлшемін өзгерту', text: 'Таңдалған нысанның бұрышынан тарт.', seed: [ball], actions: [ui('tool-select'), { a: 'tap', at: [200, 300] }, { a: 'tween', id: 'a', grab: 'se', to: { w: 340, h: 340 } }] },
  { id: 'rotate', title: 'Айналдыру', text: 'Үстіңгі сары тұтқаны айналдыр.', seed: [tree], actions: [ui('tool-select'), { a: 'tap', at: [270, 330] }, { a: 'tween', id: 'a', grab: 'rot', to: { rot: 45 } }] },
  { id: 'pencil', title: 'Қарындаш', text: 'Қолың қалай қозғалса, сызық солай шығады. Екі ұшын қоссаң, іші боялады.', seed: [], actions: [ui('tool-pencil'), { a: 'stroke', pts: wave, stroke: K, sw: 7 }] },
  { id: 'brush', title: 'Қылқалам', text: 'Жуан сызық салады. Жуандығын сырғытпамен өзгерт.', seed: [], actions: [ui('tool-brush'), ui('size'), { a: 'stroke', pts: wave, stroke: '#3AA0F2', sw: 46 }] },
  { id: 'line', title: 'Сызық', text: 'Бір нүктеден екіншісіне сүйре.', seed: [], actions: [ui('tool-line'), { a: 'stroke', pts: [[120, 420], [300, 290], [480, 160]], stroke: K, sw: 9 }] },
  { id: 'circle', title: 'Дөңгелек', text: 'Бойы мен ені әрқашан тең.', seed: [], actions: [ui('tool-circle'), { a: 'drag', node: el(300, 300, 150, 150, '#FF8A1F', o) }] },
  { id: 'ellipse', title: 'Сопақ', text: 'Дөңгелекті ұзартып немесе жалпайтып салады.', seed: [], actions: [ui('tool-ellipse'), { a: 'drag', node: el(300, 300, 210, 100, '#37B983', o) }] },
  { id: 'rect', title: 'Төртбұрыш', text: 'Үй, терезе, қорап салуға керек.', seed: [], actions: [ui('tool-rect'), { a: 'drag', node: rc(130, 190, 340, 230, '#3AA0F2', o) }] },
  { id: 'triangle', title: 'Үшбұрыш', text: 'Шатыр мен шырша осыдан шығады.', seed: [], actions: [ui('tool-triangle'), { a: 'drag', node: tr(150, 150, 300, 280, '#14784F', o) }] },
  { id: 'polygon', title: 'Көпбұрыш', text: 'Әр бұрышты бас. Соңында бірінші нүктеге қайт.', seed: [], actions: [ui('tool-polygon'), ...([[300, 100], [440, 300], [300, 500], [160, 300]] as Pt[]).map((at): DemoAction => ({ a: 'tap', at })), { a: 'tap', at: [300, 100], add: [poly([[300, 100], [440, 300], [300, 500], [160, 300]], '#39C6F4', { ...o, id: 'z' })] }] },
  { id: 'fill', title: 'Шелек', text: 'Түс таңдап, тұйық пішіннің ішін бас.', seed: [ball, box], actions: [ui('tool-fill'), ui('color-#E8483F'), { a: 'tap', at: [390, 320], patch: { b: { fill: '#E8483F' } } }] },
  { id: 'eraser', title: 'Өшіргіш', text: 'Керек емес жердің үстінен жүргіз.', seed: [ball], actions: [ui('tool-eraser'), { a: 'stroke', pts: [[90, 250], [200, 290], [320, 340]], stroke: '#E6EDFB', sw: 44 }] },
  { id: 'picker', title: 'Тамызғы', text: 'Суреттегі түсті басып, дәл сол түспен бояуға болады.', seed: [ball, box], actions: [ui('tool-picker'), { a: 'tap', at: [390, 320] }, ui('tool-fill'), { a: 'tap', at: [190, 300], patch: { a: { fill: '#FFC93C' } } }] },
  { id: 'duplicate', title: 'Көшірме', text: 'Таңдалған нысанның егізін жасайды.', seed: [tree], actions: [ui('tool-select'), { a: 'tap', at: [270, 330] }, ui('duplicate'), { a: 'effect', add: [{ ...tree, id: 'c', x: 206, y: 206 }] }, { a: 'tween', id: 'c', to: { x: 380, y: 206 } }] },
  { id: 'copy', title: 'Есте сақтау және қою', text: 'Нысанды есте сақта да, қалағаныңша қой.', seed: [ball], actions: [ui('tool-select'), { a: 'tap', at: [200, 300] }, ui('copy'), ui('paste'), { a: 'effect', add: [{ ...ball, id: 'c', x: 146, y: 246 }] }, ui('paste'), { a: 'effect', add: [{ ...ball, id: 'd', x: 182, y: 282 }] }] },
  { id: 'layer', title: 'Қабаттар', text: 'Үстіңгі қабаттағы нысан астындағысын жауып тұрады.', seed: [ball, { ...box, x: 210 }], actions: [ui('tool-select'), { a: 'tap', at: [140, 300] }, ui('front'), { a: 'effect', top: 'a' }] },
  { id: 'group', title: 'Топтау', text: 'Бірнеше нысанды қамтып сүйре де, бір топқа біріктір.', seed: [ball, box], actions: [ui('tool-select'), { a: 'drag', node: rc(70, 160, 450, 290, null, { stroke: '#1F41BC', sw: 3, id: 'm' }) }, ui('group'), { a: 'effect', remove: 'm' }] },
  { id: 'delete', title: 'Жою', text: 'Таңдалған нысанды түгел алып тастайды.', seed: [ball, box], actions: [ui('tool-select'), { a: 'tap', at: [390, 320] }, ui('delete'), { a: 'effect', remove: 'b' }] },
  { id: 'undo', title: 'Қайтару және алға', text: 'Соңғы әрекетті қайтарады. Екінші жебе оны қалпына келтіреді.', seed: [ball, box], actions: [ui('undo'), { a: 'effect', remove: 'b' }, { a: 'wait', s: 0.8 }, ui('redo'), { a: 'effect', add: [box] }] },
]
