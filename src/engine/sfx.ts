import { useApp } from '@/app/store'

let ctx: AudioContext | null = null
type Note = [freq: number, at: number, len: number, type?: OscillatorType]
const bank = {
  tap: [[520, 0, 0.06]], place: [[330, 0, 0.07], [495, 0.05, 0.08]], step: [[210, 0, 0.07, 'triangle']], turn: [[380, 0, 0.05], [300, 0.05, 0.06]],
  crystal: [[880, 0, 0.12], [1175, 0.08, 0.14], [1568, 0.16, 0.22]], crash: [[160, 0, 0.16, 'triangle'], [110, 0.1, 0.2, 'triangle']],
  good: [[523, 0, 0.14], [659, 0.1, 0.14], [784, 0.2, 0.26]], retry: [[392, 0, 0.14], [330, 0.13, 0.2]],
  win: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.45]],
} satisfies Record<string, Note[]>
export type Sfx = keyof typeof bank

export function sfx(name: Sfx) {
  const { sfx: on, volume } = useApp.getState().settings
  if (!on || !volume || typeof AudioContext === 'undefined') return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  for (const [f, at, len, type = 'sine'] of bank[name] as Note[]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at
    o.type = type; o.frequency.value = f
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.16 * volume, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + len)
    o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + len + 0.02)
  }
}

let hum: { o: OscillatorNode; g: GainNode } | null = null
/** 3D зертхананың динамигі: жиілік берілсе, үн шығады, 0 болса, тынады */
export function buzz(freq: number) {
  const { sfx: on, volume } = useApp.getState().settings
  if (!freq || !on || !volume || typeof AudioContext === 'undefined') { if (hum && ctx) { hum.g.gain.setTargetAtTime(0, ctx.currentTime, 0.008); hum.o.stop(ctx.currentTime + 0.08); hum = null } return }
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  if (!hum) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; g.gain.value = 0; o.connect(g).connect(ctx.destination); o.start(); hum = { o, g } }
  hum.o.frequency.setValueAtTime(freq, ctx.currentTime); hum.g.gain.setTargetAtTime(0.035 * volume, ctx.currentTime, 0.008)
}
