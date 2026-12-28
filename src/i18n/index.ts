/** Тілді таңдау. Аударманы scripts/i18n.mjs құрастыру кезінде қосады: кодта мәтін қазақша жазыла береді */
export type Lang = 'kk' | 'ru'
const KEY = 'genius-lab-lang'
const read = (): Lang => { try { return localStorage.getItem(KEY) === 'ru' ? 'ru' : 'kk' } catch { return 'kk' } }
export const lang: Lang = read()
let words: Record<string, string> = {}
/** Орысша диктор мәтіні */
export let spoken: Record<string, string> = {}
const ruWords = () => import('./ru.json').then((m) => m.default as Record<string, string>)

export const t = (key: string, ...args: unknown[]) => {
  const s = words[key] ?? key
  return args.length ? s.replace(/\{(\d+)\}/g, (_, i: string) => `${args[+i]}`) : s
}
/** Сайттың қалған бөлігі осыдан кейін ғана жүктеледі, сондықтан барлық мәтін бірден дұрыс тілде шығады */
export async function loadLang() {
  if (lang === 'ru') try { [words, spoken] = await Promise.all([ruWords(), import('./ru-narration.json').then((m) => m.default as Record<string, string>)]) } catch (e) { console.error(e) }
  document.documentElement.lang = lang
  document.title = lang === 'ru' ? 'Зимний лагерь · genius_lab' : 'Қысқы лагерь · genius_lab'
}
/** Кейіпкердің мінезі сияқты сақталған дайын сөздерді де жаңа тілге көшіріп, бетті қайта ашады */
export async function setLang(to: Lang) {
  if (to === lang) return
  try {
    const { useHero } = await import('@/app/store'), ru = await ruWords(), h = useHero.getState().hero
    const map = (s: string) => (to === 'ru' ? ru[s] ?? s : Object.keys(ru).find((k) => ru[k] === s) ?? s)
    if (h.personality || h.power || h.mission) await useHero.getState().save({ personality: map(h.personality), power: map(h.power), mission: map(h.mission) })
  } catch (e) { console.error(e) }
  try { localStorage.setItem(KEY, to) } catch { /* жеке режим: тіл осы бетте ғана ауыспайды */ }
  location.reload()
}
