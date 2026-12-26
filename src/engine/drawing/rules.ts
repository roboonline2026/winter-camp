import { absPts, bbox, center, type DNode, erasedShare, hits, isClosed, pathLength, type Pt } from './nodes'
import { isOrange } from './color'
import type { Log } from './store'

/** Жаттығудың тексеру ережелері. Мазмұн файлында тек осы сипаттамалар жазылады. */
export type Rule =
  | { rule: 'road'; from: Pt; to: Pt; radius: number }
  | { rule: 'two-widths'; ratio: number }
  | { rule: 'segments'; segs: [Pt, Pt][]; tol: number }
  | { rule: 'shape-at'; type: 'ellipse' | 'rect' | 'triangle'; cx: number; cy: number; w: number; h: number; tol: number }
  | { rule: 'filled'; id: string; color?: 'orange' }
  | { rule: 'erased'; id: string; keep: string[] }
  | { rule: 'undone'; id: string }
  | { rule: 'moved-to'; id: string; cx: number; cy: number; tol: number }
  | { rule: 'copy-at'; id: string; cx: number; cy: number; tol: number }
  | { rule: 'size'; id: string; w: number; tol: number }
  | { rule: 'above'; id: string; below: string; say?: string }
  | { rule: 'removed'; id: string; keep: string[] }
  | { rule: 'count-shape'; type: DNode['type']; min: number; within?: { x: number; y: number; w: number; h: number } }
  | { rule: 'polygon'; minSides: number }
  | { rule: 'rotated'; id: string; deg: number; tol: number }
  | { rule: 'grouped'; ids: string[] }
  | { rule: 'colors'; min: number }

export interface Check { ok: boolean; hint?: string }
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r
const names = { ellipse: 'дөңгелек', rect: 'тіктөртбұрыш', triangle: 'үшбұрыш' }
export const allColors = (ns: DNode[]): string[] => [...new Set(ns.flatMap((n) => n.type === 'group' ? allColors(n.children ?? []) : [n.fill, n.fill ? null : n.stroke].filter((c): c is string => !!c)))]

export function check(r: Rule, nodes: DNode[], seed: DNode[], log: Log[]): Check {
  const get = (id: string) => nodes.find((n) => n.id === id)
  const fresh = nodes.filter((n) => !seed.some((s) => s.id === n.id))
  const no = (hint: string): Check => ({ ok: false, hint })
  const yes: Check = { ok: true }
  const keepAll = (ids: string[]) => ids.every((id) => { const n = get(id); return n && erasedShare(n) < 0.15 })
  switch (r.rule) {
    case 'road': {
      const s = fresh.filter((n) => n.type === 'path')
      if (!s.length) return no('Қарындашты таңда да, саусағыңды немесе тінтуірді жібермей, жол сыз.')
      for (const n of s) {
        const p = absPts(n), a = p[0], b = p[p.length - 1]
        const ends = (near(a, r.from, r.radius) && near(b, r.to, r.radius)) || (near(b, r.from, r.radius) && near(a, r.to, r.radius))
        if (ends) return pathLength(p) > 1.08 * Math.hypot(a[0] - b[0], a[1] - b[1]) ? yes : no('Жол тым түзу шықты. Тау жолы бұралаң болады: қолыңды толқындатып көр.')
      }
      return no('Жол бір үйден басталып, екінші үйге жетуі керек. Екі шамшырақты қос.')
    }
    case 'two-widths': {
      const ws = fresh.filter((n) => ['path', 'line'].includes(n.type)).map((n) => n.sw)
      if (ws.length < 2) return no('Екі сызық керек: біреуі жіңішке, біреуі жуан.')
      return Math.max(...ws) / Math.min(...ws) >= r.ratio ? yes : no('Екі сызық та бірдей жуандықта. «Жуандық» сырғытпасын жылжытып, тағы сыз.')
    }
    case 'segments': {
      const ls = fresh.filter((n) => n.type === 'line' || n.type === 'path').map(absPts)
      const done = r.segs.filter(([a, b]) => ls.some((p) => {
        const s = p[0], e = p[p.length - 1]
        const straight = pathLength(p) < 1.12 * Math.hypot(s[0] - e[0], s[1] - e[1])
        return straight && ((near(s, a, r.tol) && near(e, b, r.tol)) || (near(s, b, r.tol) && near(e, a, r.tol)))
      })).length
      return done === r.segs.length ? yes : no(done ? 'Бір жағы дайын! Енді шатырдың екінші жағын сыз.' : '«Сызық» құралымен қабырғаның бұрышынан шатырдың ұшына дейін сүйре.')
    }
    case 'shape-at': {
      const s = fresh.filter((n) => n.type === r.type)
      if (!s.length) return no(`Бізге ${names[r.type]} керек. Құралдар ішінен соны тауып бас.`)
      const okPos = s.filter((n) => near(center(n), [r.cx, r.cy], r.tol))
      if (!okPos.length) return no('Пішін дұрыс, бірақ орны алыстау. Нүктелі сызықтың үстіне сал.')
      if (okPos.some((n) => Math.abs(n.w - r.w) <= r.tol * 1.6 && Math.abs(n.h - r.h) <= r.tol * 1.6)) return yes
      return no(okPos[0].w < r.w ? 'Орны дәл! Енді сәл үлкенірек етіп сал.' : 'Орны дәл! Енді сәл кішірек етіп сал.')
    }
    case 'filled': {
      const n = get(r.id), s = seed.find((k) => k.id === r.id)
      const c = n?.fill
      if (!n || !c || c === s?.fill) return no(log.some((l) => l.a === 'fill') ? 'Басқа пішін боялды. Нұсқауда айтылған пішіннің ішін бас.' : 'Шелекті таңда, түсін таңда да, пішіннің ішін бас.')
      return r.color === 'orange' && !isOrange(c) ? no('Боялды! Бірақ сәбіз қандай түсті еді? Қызғылт сарыны таңда.') : yes
    }
    case 'erased': {
      if (!keepAll(r.keep)) return no('Керек сызық та өшіп кетті. «Қайтару» батырмасын басып, абайлап қайта көр.')
      const n = get(r.id)
      return !n || erasedShare(n) > 0.8 ? yes : no(n.erase ? 'Сәл қалды. Артық сызықтың қалған бөлігін де өшір.' : 'Өшіргішпен артық сызықтың үстінен жүргіз.')
    }
    case 'undone':
      if (!log.some((l) => l.a === 'undo')) return no('Дақты өшіргішсіз де алуға болады. Артқа иілген жебені бас.')
      return get(r.id) ? no('Дақ әлі тұр. «Қайтару» батырмасын тағы бас.') : yes
    case 'moved-to': {
      const n = get(r.id)
      if (!n) return no('Нысан жоғалып кетті. «Қайтару» батырмасын бас.')
      return near(center(n), [r.cx, r.cy], r.tol) ? yes : no('Таңдау құралымен нысанды ұстап, нүктелі шеңберге апар.')
    }
    case 'copy-at': {
      if (!get(r.id)) return no('Бірінші құлақ та керек. «Қайтару» батырмасын бас.')
      if (!fresh.length) return no('Құлақты бір рет бас, кейін «Көшірме» батырмасын бас.')
      return fresh.some((n) => near(center(n), [r.cx, r.cy], r.tol)) ? yes : no('Көшірме дайын! Енді оны нүктелі сызықтың үстіне жылжыт.')
    }
    case 'size': {
      const n = get(r.id)
      if (!n) return no('Нысан жоғалып кетті. «Қайтару» батырмасын бас.')
      if (Math.abs(n.w - r.w) <= r.tol) return yes
      return no(n.w < r.w ? 'Бұрышындағы дөңгелекті сыртқа тарт: шырша үлкейеді.' : 'Тым үлкейіп кетті. Бұрышын ішке қарай итер.')
    }
    case 'above': {
      const i = nodes.findIndex((n) => n.id === r.id), j = nodes.findIndex((n) => n.id === r.below)
      return i > j && j >= 0 ? yes : no(r.say ?? 'Қалпақты таңда да, «Алдыңғы қабат» батырмасын бас.')
    }
    case 'removed':
      if (!keepAll(r.keep)) return no('Кейіпкер де өшіп кетті. «Қайтару» батырмасын бас.')
      return get(r.id) ? no('Ақ төртбұрыштың бос бұрышын басып таңда да, «Жою» батырмасын бас.') : yes
    case 'count-shape': {
      const f = r.within
      const c = fresh.filter((n) => n.type === r.type && (!f || (() => { const [x, y] = center(n); return x > f.x && y > f.y && x < f.x + f.w && y < f.y + f.h })())).length
      return c >= r.min ? yes : no(`Әзірге ${c}. Тағы ${r.min - c} пішін қос.`)
    }
    case 'polygon': {
      const p = fresh.filter((n) => n.type === 'polygon' && n.pts)
      if (!p.length) return no('Нүктелерді біртіндеп бас. Соңында бірінші нүктені қайта бас.')
      return p.some((n) => n.pts!.length >= r.minSides) ? yes : no(`Кемінде ${r.minSides} бұрыш керек.`)
    }
    case 'rotated': {
      const n = get(r.id)
      if (!n) return no('Нысан жоғалып кетті. «Қайтару» батырмасын бас.')
      const d = Math.abs((((n.rot - r.deg) % 360) + 540) % 360 - 180)
      return d <= r.tol ? yes : no('Нысанның үстіндегі дөңгелек тұтқаны ұстап, айналдыр.')
    }
    case 'grouped': return nodes.some((n) => n.type === 'group' && (n.children?.length ?? 0) >= r.ids.length) ? yes : no('Бос жерден бастап барлығын қамтитын төртбұрыш сүйре. Кейін «Топтау» батырмасын бас.')
    case 'colors': return allColors(fresh).length >= r.min ? yes : no(`Кемінде ${r.min} түрлі түс қолдан.`)
  }
}
export const checkAll = (rules: Rule[], nodes: DNode[], seed: DNode[], log: Log[]): Check =>
  rules.map((r) => check(r, nodes, seed, log)).find((c) => !c.ok) ?? { ok: true }

export const openShapeMessage = 'Пішіннің ашық жері бар, сондықтан бояу сыртқа ағып кетеді. Алдымен сызықтың екі ұшын қос.'
export { bbox, hits, isClosed }
