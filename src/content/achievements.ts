import type { ProgressState } from '@/app/store'
import { levels } from './levels'

export interface Achievement { id: string; title: string; text: string; icon: 'brush' | 'palette' | 'route' | 'repeat' | 'bug' | 'mountain' | 'code' | 'gem' | 'grid' | 'book' | 'lamp' | 'map' | 'image' | 'axes' | 'film' | 'zap' | 'flask' | 'trophy' | 'plug'; test: (s: ProgressState) => boolean }
const done = (s: ProgressState, ids: number[]) => ids.every((i) => s.levels[i]?.doneAt)
const chapter = (c: number) => levels.filter((l) => l.chapter === c).map((l) => l.id)
export const countLevels = (s: Pick<ProgressState, 'levels'>) => Object.values(s.levels).filter((l) => l.doneAt).length

export const achievements: Achievement[] = [
  { id: 'sprite', title: 'Алғашқы спрайтым', text: 'Өз кейіпкеріңді салып, сақтадың.', icon: 'brush', test: (s) => !!s.activities.sprite?.done },
  { id: 'theory', title: 'Ойын зерттеушісі', text: 'Ойынның қалай жұмыс істейтінін білдің.', icon: 'book', test: (s) => !!s.activities.games?.done },
  { id: 'pixel', title: 'Пиксель шебері', text: '8×8 торда өз суретіңді салдың.', icon: 'grid', test: (s) => !!s.activities.graphics?.doneSteps.includes('pixel-free') },
  { id: 'designer', title: 'Жас дизайнер', text: 'Барлық сурет құралын игердің.', icon: 'palette', test: (s) => !!s.activities.tools?.done },
  { id: 'algorithm', title: 'Алғашқы алгоритм', text: 'Командаларды дұрыс ретпен қойдың.', icon: 'route', test: (s) => !!s.activities.algorithms?.done },
  { id: 'loop', title: 'Цикл шебері', text: '«Сиқырлы көпір» тарауын аяқтадың.', icon: 'repeat', test: (s) => done(s, chapter(4)) },
  { id: 'debug', title: 'Қате іздеуші', text: 'Бес бағдарламаның қатесін түзеттің.', icon: 'bug', test: (s) => done(s, chapter(5)) },
  { id: 'explorer', title: 'Қарлы әлем зерттеушісі', text: 'Он бес деңгейден өттің.', icon: 'mountain', test: (s) => countLevels(s) >= 15 },
  { id: 'gems', title: 'Кристалл жинаушы', text: 'Отыз кристалл жинадың.', icon: 'gem', test: (s) => s.crystals >= 30 },
  { id: 'coder', title: 'Жас бағдарламашы', text: 'Негізгі отыз деңгейдің бәрін өттің.', icon: 'code', test: (s) => done(s, levels.filter((l) => l.id <= 30).map((l) => l.id)) },
  { id: 'author', title: 'Деңгей авторы', text: 'Өз деңгейіңді жасап, өзің өттің.', icon: 'map', test: (s) => s.customSolved > 0 },
  { id: 'lights', title: 'Қала жарығы', text: 'Бірінші күнді толық аяқтадың.', icon: 'lamp', test: (s) => !!s.activities.final?.done },
  { id: 'world', title: 'Әлем авторы', text: 'Ойынға өз фоныңды салдың.', icon: 'image', test: (s) => !!s.activities.world?.done },
  { id: 'coords', title: 'Нүкте мергені', text: 'Координата бойынша кез келген орынды табасың.', icon: 'axes', test: (s) => !!s.activities.coords?.done },
  { id: 'animator', title: 'Жас аниматор', text: 'Кейіпкеріңнің екінші костюмін салдың.', icon: 'film', test: (s) => !!s.activities.costume?.done },
  { id: 'rules', title: 'Ереже шебері', text: 'Ойыныңа ұпай, кедергі және шарт қостың.', icon: 'zap', test: (s) => !!s.activities.build3?.done },
  { id: 'tester', title: 'Кәсіби сынаушы', text: 'Төрт сынған ойынды жөндедің.', icon: 'flask', test: (s) => !!s.activities.testing?.done },
  { id: 'gamedev', title: 'Ойын авторы', text: 'Толық ойыныңды аяқтап, басқаларға көрсеттің.', icon: 'trophy', test: (s) => !!s.activities.build4?.done },
  { id: 'inventor', title: 'Бас инженер', text: '3D зертханадағы 15 құрылғының бәрін жинап шықтың.', icon: 'plug', test: (s) => (s.activities.circuit?.doneSteps.length ?? 0) >= 15 },
  { id: 'engineer', title: 'Жас инженер', text: '3D зертханада төрт құрылғы жинап, іске қостың.', icon: 'plug', test: (s) => ['lamp', 'traffic', 'door', 'auto'].every((k) => s.activities.circuit?.doneSteps.includes(k)) },
]
