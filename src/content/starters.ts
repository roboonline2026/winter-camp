import { type Blk, stacksOf, toSb3 } from './blocks'
import { FRAME, bgNodes } from './backgrounds'
import { DOOR, KEY_AT, mazes, START, WALL } from './mazes'
import { picture, wholeTemplate } from './art'
import type { HeroData } from '@/app/types'
import { docSvg } from '@/engine/drawing/nodes'
import { makeSprite, svgToCanvas } from '@/engine/drawing/raster'

interface Look { name: string; url: string; w: number; h: number }
export interface Starter { backdrops: Look[]; sprites: { name: string; x: number; y: number; size: number; costumes: Look[]; blocks?: Record<string, unknown> }[] }
type Prop = { pic: string; name: string; x: number; y: number; size: number }
/** Эфирдегі жобаның бастамасы: фон, кейіпкер орны және сол күнге керек заттар */
export const starters: Record<number, { bgs: string[]; hero: [number, number]; props: Prop[] }> = {
  1: { bgs: ['field', 'forest'], hero: [0, -70], props: [{ pic: 'flake', name: 'Қар ұшқыны', x: 60, y: 130, size: 14 }] },
  2: { bgs: ['forest', 'field'], hero: [0, -90], props: [{ pic: 'gift', name: 'Сыйлық', x: 0, y: 130, size: 24 }] },
  3: { bgs: ['field', 'over'], hero: [-150, -80], props: [{ pic: 'rock', name: 'Тас', x: 190, y: -100, size: 28 }] },
  4: { bgs: ['cave', 'lake', 'win'], hero: START, props: [{ pic: 'key', name: 'Кілт', x: KEY_AT[0], y: KEY_AT[1], size: 14 }, { pic: 'door', name: 'Есік', x: DOOR[0], y: DOOR[1], size: 22 }, { pic: 'crystal', name: 'Қазына', x: DOOR[0], y: DOOR[1], size: 16 }] },
}
const titles: Record<string, string> = { field: 'Қарлы алаң', forest: 'Шыршалы орман', lake: 'Мұзды көл', cave: 'Кристалл үңгірі', over: 'Ойын бітті', win: 'Жеңіс' }
/** Соңғы экран: кәдімгі фонның үстіне жазу түседі */
const ends: Record<string, [bg: string, color: string]> = { over: ['night', 'rgba(16,32,92,.8)'], win: ['field', 'rgba(20,132,92,.88)'] }
const backdrop = async (id: string): Promise<Look> => {
  const end = ends[id], c = await svgToCanvas(docSvg(bgNodes({ preset: end?.[0] ?? id }), 960, FRAME), 960, 720)
  if (end) {
    // Қаріптің қазақша әріптері бөлек файлда: жазудан бұрын жүктелуі керек
    const face = `800 110px ${getComputedStyle(document.body).fontFamily}`, g = c.getContext('2d')!
    await document.fonts.load(face, titles[id]).catch(() => [])
    g.fillStyle = end[1]; g.fillRect(0, 230, 960, 260); g.fillStyle = '#fff'; g.font = face; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(titles[id], 480, 365, 880)
  }
  return { name: titles[id] ?? id, url: c.toDataURL('image/png'), w: 960, h: 720 }
}
/** 4-күннің лабиринті: екі костюм және дайын бағдарлама. Бағдарлама фонға қарай костюмін ауыстырады */
const wallCode: Blk[] = [['onbg', titles.cave], ['show'], ['goto', 0, 0], ['wear', '1-деңгей'], ['onbg', titles.lake], ['wear', '2-деңгей'], ['onbg', titles.win], ['hide']]
const maze = () => ({ name: 'Қабырға', x: 0, y: 0, size: 100, blocks: toSb3(stacksOf(wallCode)).blocks, costumes: mazes.map((m, i): Look => {
  const c = document.createElement('canvas'); c.width = 960; c.height = 720
  const g = c.getContext('2d')!; g.fillStyle = WALL
  for (const [x, y, w, h] of m) g.fillRect((x - w / 2 + 240) * 2, (180 - y - h / 2) * 2, w * 2, h * 2)
  return { name: `${i + 1}-деңгей`, url: c.toDataURL('image/png'), w: 960, h: 720 }
}) })

/** Бір суреттен жүріс жұбын жасайды: екінші костюм сәл қисаяды */
async function sway(s: Look): Promise<Look[]> {
  const img = new Image(); img.src = s.url; await img.decode()
  const draw = (deg: number): Look => {
    const c = document.createElement('canvas'), w = Math.round(s.w * 1.16), h = Math.round(s.h * 1.16); c.width = w; c.height = h
    const g = c.getContext('2d')!; g.translate(w / 2, h / 2); g.rotate((deg * Math.PI) / 180); g.drawImage(img, -s.w / 2, -s.h / 2, s.w, s.h)
    return { name: deg < 0 ? 'жүріс 1' : 'жүріс 2', url: c.toDataURL('image/png'), w, h }
  }
  return [draw(-4), draw(4)]
}
/** day = 0 – еркін жоба: қарлы алаң мен баланың кейіпкері */
export async function makeStarter(day: number, hero: HeroData): Promise<Starter> {
  const s = starters[day] ?? { bgs: ['field'], hero: [0, -60] as [number, number], props: [] }, w = hero.walk, own = hero.sprite
  let looks: Look[]
  if (own && w && w.src === own.url) looks = w.urls.map((url, i) => ({ name: `жүріс ${i + 1}`, url, w: w.w, h: w.h }))
  else {
    const one = own ?? (await makeSprite(wholeTemplate('penguin')))
    if (!one) throw new Error('hero')
    looks = await sway({ name: '', url: one.url, w: one.w, h: one.h })
  }
  const props = await Promise.all(s.props.map(async (p) => {
    const m = await makeSprite(picture(p.pic)); if (!m) throw new Error(p.pic)
    return { name: p.name, x: p.x, y: p.y, size: p.size, costumes: [{ name: p.name, url: m.url, w: m.w, h: m.h }] }
  }))
  return { backdrops: await Promise.all(s.bgs.map(backdrop)), sprites: [{ name: hero.name.trim() || 'Кейіпкерім', x: s.hero[0], y: s.hero[1], size: day === 4 ? 30 : 50, costumes: looks }, ...props, ...(day === 4 ? [maze()] : [])] }
}
