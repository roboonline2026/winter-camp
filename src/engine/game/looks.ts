import { nodeSvg, unionBox } from '@/engine/drawing/nodes'
import { picture, wholeTemplate } from '@/content/art'
import { fitDims, type Dims } from './runtime'
import type { Assets, GSprite } from './types'

export const library: { id: string; name: string }[] = [
  { id: 'crystal', name: 'Кристалл' }, { id: 'cloud', name: 'Боран бұлты' }, { id: 'rock', name: 'Тас' }, { id: 'snowball', name: 'Қар домалағы' }, { id: 'star', name: 'Жұлдыз' }, { id: 'heart', name: 'Жүрек' }, { id: 'gift', name: 'Сыйлық' },
  { id: 'flake', name: 'Қар ұлпасы' }, { id: 'tree', name: 'Шырша' }, { id: 'house', name: 'Үй' }, { id: 'lamp', name: 'Шам' }, { id: 'door', name: 'Есік' }, { id: 'car', name: 'Көлік' }, { id: 'ball', name: 'Доп' }, { id: 'ship', name: 'Ғарыш кемесі' }, { id: 'mitten', name: 'Қолғап' },
  { id: 'rabbit', name: 'Қоян' }, { id: 'penguin', name: 'Пингвин' }, { id: 'snowman', name: 'Аққала' }, { id: 'robot', name: 'Робот' }, { id: 'bear', name: 'Аю' },
]
const boxes: Record<string, { x: number; y: number; w: number; h: number }> = {}
export const boxOf = (id: string) => (boxes[id] ??= (() => { const ns = picture(id); return ns.length ? unionBox(ns) : { x: 0, y: 0, w: 600, h: 600 } })())
const svg: Record<string, string> = {}
/** Суреттің екінші костюмі: пингвиннің аяғы алмасады, қалғаны сәл еңкейеді (Stage ішінде) */
export function lookSvg(id: string, costume = 0): string {
  const key = `${id}${costume}`
  return (svg[key] ??= (id === 'penguin' && costume ? wholeTemplate('penguin').map((n) => (n.id === 'penguin-limbs-2' ? { ...n, y: n.y - 34 } : n)) : picture(id)).map((n) => nodeSvg(n, `k${costume}`)).join(''))
}
export const dimsFor = (assets: Assets): Dims => (s: GSprite) => {
  if (s.look === 'hero') return assets.hero ? fitDims(assets.hero.w, assets.hero.h) : { w: 70, h: 90 }
  if (s.img) return fitDims(s.img.w, s.img.h)
  const b = boxOf(s.look)
  return fitDims(b.w, b.h)
}
