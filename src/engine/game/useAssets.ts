import { useEffect, useMemo } from 'react'
import { useHero } from '@/app/store'
import { makePair } from '@/engine/drawing/raster'
import type { Assets, GameDoc } from './types'

/** Оқушының кейіпкерін ойынға дайындайды. Кейіпкер кейін өзгерсе, екінші костюмнің жұбы қайта салынады. */
export function useAssets(): Assets {
  const { hero, save } = useHero(), { sprite, walk, nodes, name } = hero
  const stale = !!walk && !!sprite && walk.src !== sprite.url
  useEffect(() => {
    if (!stale || !walk || !sprite) return
    let on = true
    void makePair(nodes, walk.nodes).then((p) => { if (on && p) void save({ walk: { ...walk, ...p, src: sprite.url } }) }).catch(() => {})
    return () => { on = false }
  }, [stale]) // eslint-disable-line
  return useMemo(() => ({ hero: !sprite ? null : walk && !stale ? { urls: walk.urls, w: walk.w, h: walk.h, walk: true, name } : { urls: [sprite.url, sprite.url], w: sprite.w, h: sprite.h, walk: false, name } }), [sprite, walk, stale, name])
}
/** Ойындағы «Кейіпкерім» орнына баланың қойған аты шығады */
export const named = (doc: GameDoc, assets: Assets): GameDoc => (assets.hero?.name ? { ...doc, sprites: doc.sprites.map((s) => (s.look === 'hero' ? { ...s, name: assets.hero!.name } : s)) } : doc)
