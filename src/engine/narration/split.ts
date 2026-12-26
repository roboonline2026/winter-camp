/** Диктор мәтінін субтитр сөйлемдеріне бөледі. Аудио скрипті де осыны қолданады. */
export const split = (text: string): string[] => text.match(/[^.!?…]+[.!?…]+[»"]?|[^.!?…]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? []
/** Дауыссыз режимде баланың оқып үлгеруіне жететін уақыт (секунд). */
export const readingTime = (s: string) => 0.9 + s.length * 0.068
export function cuesFor(sentences: string[], duration?: number): { cues: number[]; total: number } {
  const w = sentences.map(readingTime), sum = w.reduce((a, b) => a + b, 0), k = duration ? duration / Math.max(sum, 0.01) : 1
  const cues: number[] = []
  let t = 0
  for (const v of w) { cues.push(t); t += v * k }
  return { cues, total: t }
}
