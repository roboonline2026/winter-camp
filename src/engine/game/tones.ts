type Note = [freq: number, at: number, len: number, type?: OscillatorType]
/** Ойын дыбыстары: файлсыз, Web Audio арқылы */
export const tones: Record<string, Note[]> = {
  bell: [[1047, 0, 0.3], [1568, 0.02, 0.35]], gem: [[880, 0, 0.12], [1175, 0.08, 0.14], [1568, 0.16, 0.22]], jump: [[330, 0, 0.08], [494, 0.06, 0.08], [659, 0.12, 0.12]],
  hit: [[160, 0, 0.16, 'triangle'], [110, 0.1, 0.22, 'triangle']], win: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.45]], sad: [[392, 0, 0.2], [330, 0.18, 0.22], [262, 0.38, 0.4]],
}
let ctx: AudioContext | null = null
export function tone(name: string, volume: number) {
  if (!volume || typeof AudioContext === 'undefined' || !tones[name]) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  for (const [f, at, len, type = 'sine'] of tones[name]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + at
    o.type = type; o.frequency.value = f
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.16 * volume, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + len)
    o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + len + 0.02)
  }
}
