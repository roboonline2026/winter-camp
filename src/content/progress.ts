import type { ProgressState } from '@/app/store'
import { countLevels } from './achievements'
import { dayOf, plans, ready } from './days'
import { levels, targetFor } from './levels'

export const targetOf = (s: Pick<ProgressState, 'profile'>) => targetFor[s.profile?.age ?? '10-11']
/** Эфир мен үзіліс міндетті емес, қалғаны күннің барысына кіреді */
const main = (day: number) => plans[day].filter((a) => !/^(live|break)/.test(a.id)).map((a) => a.id)
/** Күннің нақты барысы. 1-күнде деңгейлер екі сабаққа тең, өйткені олар жарты сағат алады */
export const overall = (s: ProgressState, day = 1) => {
  const ids = main(day).filter((id) => id !== 'levels'), done = ids.filter((id) => s.activities[id]?.done).length
  return day === 1 ? (done + Math.min(1, countLevels(s) / targetOf(s)) * 2) / (ids.length + 2) : done / ids.length
}
export const isDone = (s: ProgressState, id: string) => (id === 'levels' ? countLevels(s) >= targetOf(s) : !!s.activities[id]?.done)
/** Бала соңғы рет қай күнде болса, басты бет сол күнді көрсетеді */
export const currentDay = (s: ProgressState) => dayOf(s.lastRoute) ?? 1
export const nextDay = (s: ProgressState) => ready.find((d) => d > currentDay(s))
export const quizOf = (s: ProgressState, day: number) => (day === 1 ? s.quiz : s.quizzes?.[day] ?? null)
export const currentActivity = (s: ProgressState, day = currentDay(s)) => {
  if (overall(s, day) >= 1) return undefined
  const last = s.lastRoute && plans[day].find((a) => a.to === s.lastRoute || (a.id === 'levels' && s.lastRoute!.startsWith('/lab')))
  return last && !isDone(s, last.id) ? last : plans[day].find((a) => !isDone(s, a.id))
}
export const currentRoute = (s: ProgressState, day = currentDay(s)) => {
  const a = currentActivity(s, day)
  if (!a) return `/results/${day}`
  return a.id === 'levels' ? `/lab/${levels.find((l) => !s.levels[l.id]?.doneAt)?.id ?? ''}` : a.to
}
const step = (s: ProgressState, id: string, k: string) => !!s.activities[id]?.doneSteps.includes(k)
export const skills: { id: string; day?: number; title: string; parent: string; test: (s: ProgressState) => boolean }[] = [
  { id: 'parts', title: 'Ойынның бөліктерін ажыратамын', parent: 'Сахна, фон, спрайт, костюм және команда ұғымдарын түсінеді.', test: (s) => isDone(s, 'games') },
  { id: 'pixel', title: 'Суретті пиксельден құрай аламын', parent: 'Сандық суреттің пиксельден тұратынын біледі, 8×8 торда сурет салды.', test: (s) => !!s.activities.graphics?.doneSteps.includes('pixel-free') },
  { id: 'design', title: 'Графикалық редактормен жұмыс істеймін', parent: 'Пішін, қабат, көшірме, топтау сияқты редактор құралдарын қолданады.', test: (s) => isDone(s, 'tools') },
  { id: 'color', title: 'Контрасты бар түс таңдаймын', parent: 'Жылы және суық түсті ажыратады, фонда анық көрінетін түс таңдайды.', test: (s) => !!s.activities.graphics?.doneSteps.includes('contrast-try') },
  { id: 'hero', title: 'Өз кейіпкерімді жасадым', parent: 'Мөлдір фоны бар өз ойын кейіпкерін басынан аяғына дейін салды.', test: (s) => isDone(s, 'sprite') },
  { id: 'algo', title: 'Алгоритм құрастырамын', parent: 'Командаларды дұрыс ретпен қояды, реттің нәтижеге әсерін түсіндіреді.', test: (s) => isDone(s, 'algorithms') },
  { id: 'dir', title: 'Бағытты бағдарлаймын', parent: 'Кейіпкердің көзімен қарап, оңға және солға бұрылысты жоспарлайды.', test: (s) => [6, 7, 8, 10].every((i) => s.levels[i]?.doneAt) },
  { id: 'loop', title: 'Цикл қолданамын', parent: 'Қайталанған әрекетті көріп, бағдарламаны циклмен қысқартады.', test: (s) => [16, 17, 19].every((i) => s.levels[i]?.doneAt) },
  { id: 'debug', title: 'Қатені өзім табамын', parent: 'Дайын бағдарламаны қадамдап тексеріп, қатесін түзетеді.', test: (s) => [21, 22, 23].every((i) => s.levels[i]?.doneAt) },
  { id: 'bg', day: 2, title: 'Өз ойын әлемімді саламын', parent: 'Фонды қабаттап салады, алыс пен жақынды түс және өлшем арқылы көрсетеді.', test: (s) => isDone(s, 'world') },
  { id: 'xy', day: 2, title: 'Координатамен орын табамын', parent: 'x және y мәні бойынша нүктені табады, теріс санның мағынасын түсінеді.', test: (s) => step(s, 'coords', 'set') && step(s, 'coords', 'goto') },
  { id: 'keys', day: 2, title: 'Кейіпкерді пернемен басқарамын', parent: 'Перне оқиғасы мен координатаны байланыстырып, төрт бағытты өзі бағдарламалайды.', test: (s) => step(s, 'keys', 'updown') },
  { id: 'anim', day: 2, title: 'Анимация жасаймын', parent: 'Екі костюмді алмастырып, жүріс анимациясын құрады.', test: (s) => isDone(s, 'anim') && isDone(s, 'costume') },
  { id: 'event', day: 3, title: 'Оқиғаға жауап жазамын', parent: 'Перне, жанасу және басу оқиғаларын ажыратып, дұрыс спрайтқа бағдарлама жазады.', test: (s) => isDone(s, 'rules') },
  { id: 'var', day: 3, title: 'Айнымалымен ұпай санаймын', parent: 'Айнымалыға мән беру мен оны өзгертудің айырмасын біледі.', test: (s) => isDone(s, 'vars') },
  { id: 'if', day: 3, title: 'Шарт қолданамын', parent: '«Егер… болса» құрылымымен жеңіс және жеңіліс шартын құрады.', test: (s) => step(s, 'ifs', 'win') },
  { id: 'rand', day: 3, title: 'Кездейсоқ санды пайдаланамын', parent: 'Аралықты өзі таңдап, әр жолы өзгеретін ойын жасайды.', test: (s) => step(s, 'chance', 'fall') },
  { id: 'plan', day: 4, title: 'Ойынның жоспарын құрамын', parent: 'Мәзір, мақсат, кедергі және аяқталу шартын алдын ала ойластырады.', test: (s) => isDone(s, 'design') },
  { id: 'level', day: 4, title: 'Деңгей мен таймер қосамын', parent: 'Бірнеше деңгейлі ойын жасап, қиындықты біртіндеп өсіреді, уақытты санайды.', test: (s) => isDone(s, 'stages') },
  { id: 'test', day: 4, title: 'Ойынды сынап, жөндеймін', parent: 'Басқаның бағдарламасын оқып, қатенің себебін тауып түзетеді, дұрыс пікір айтады.', test: (s) => isDone(s, 'testing') },
  { id: 'uno', day: 5, title: 'Arduino UNO-ға бөлшек жалғаймын', parent: 'Қуат пен сигнал аяғын ажыратады, виртуалды UNO-ға шам мен батырманы өзі жалғады.', test: (s) => step(s, 'circuit', 'traffic') && step(s, 'circuit', 'door') },
  { id: 'sensor', day: 5, title: 'Датчикке жауап беретін құрылғы жинаймын', parent: 'Қашықтық датчигінің мәніне шек қойып, өзі ашылатын есікті баптайды.', test: (s) => step(s, 'circuit', 'auto') },
  { id: 'publish', day: 4, title: 'Толық ойын шығардым', parent: 'Мәзірі, деңгейлері, дыбысы және соңғы экрандары бар өз ойынын аяқтады.', test: (s) => isDone(s, 'build4') },
]
export const skillsOf = (day: number) => skills.filter((k) => (k.day ?? 1) === day)
