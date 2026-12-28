import { docSvg } from '@/engine/drawing/nodes'
import { bgNodes, FRAME } from '@/content/backgrounds'
import { svgToCanvas } from '@/engine/drawing/raster'
import type { Assets, GameDoc } from './types'

/** Жобалар тізіміне арналған кішкентай сурет */
export const bgThumb = async (b: Parameters<typeof bgNodes>[0]) => (await svgToCanvas(docSvg(bgNodes(b), 320, FRAME), 320, 240)).toDataURL('image/jpeg', 0.8)
const safe = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
/** Интернетсіз ашылатын бір ғана HTML файл: ойнатқыш, ойын және кейіпкер ішінде */
export function gameHtml(player: string, doc: GameDoc, assets: Assets) {
  const data = JSON.stringify({ doc, assets }).replace(/</g, '\\u003c')
  return `<!doctype html><html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safe(doc.title || 'Менің ойыным')}</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#10205C;color:#fff;font-family:system-ui,sans-serif;padding:12px}#game{width:100%}</style></head><body><div id="game"></div><script id="data" type="application/json">${data}</script><script>${player.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
}
export async function exportGame(doc: GameDoc, assets: Assets) {
  const r = await fetch(`${import.meta.env.BASE_URL}player/player.js`)
  if (!r.ok || !/javascript/.test(r.headers.get('content-type') ?? '')) throw new Error('player')
  return new Blob([gameHtml(await r.text(), doc, assets)], { type: 'text/html' })
}
