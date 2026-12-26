export interface Activity { id: string; title: string; text: string; time: string; minutes: number; to: string; icon: 'radio' | 'gamepad' | 'shapes' | 'brush' | 'smile' | 'coffee' | 'list' | 'blocks' | 'flag' | 'image' | 'axes' | 'keyboard' | 'film' | 'wand' | 'zap' | 'heart' | 'dice' | 'split' | 'plan' | 'layers' | 'sound' | 'bug' | 'plug' }
export interface Day { id: number; title: string; text: string; ready: boolean; topics: string[]; make: string; color: string; pic: string }

export const days: Day[] = [
  { id: 1, title: 'Менің алғашқы кейіпкерім', text: 'Кейіпкер саласың, оған команда беруді үйренесің.', ready: true, pic: 'snowman', color: '#1F41BC', make: 'Өз спрайтың және 40 деңгейлік саяхат', topics: ['Ойын қалай жұмыс істейді', 'Спрайт пен фон', 'Пиксель, пішін, түс', 'Сурет құралдары', 'Команда мен алгоритм', 'Цикл', 'Қатені түзету'] },
  { id: 2, title: 'Өз әлемімді құрастырамын', text: 'Кейіпкерің тұратын қысқы әлемді саласың.', ready: true, pic: 'mountain', color: '#1B8FB8', make: 'Пернемен басқарылатын кейіпкері бар қысқы әлем', topics: ['Фон салу', 'Ойын ортасы', 'Сахна координаталары', 'X және Y осьтері', 'Кейіпкерді қозғалту', 'Пернетақтамен басқару', 'Костюмдер мен анимация'] },
  { id: 3, title: 'Ойыныма ереже қосамын', text: 'Ұпай, мүмкіндік және кедергі қосасың.', ready: true, pic: 'crystal', color: '#7446C9', make: 'Сыйлық жиналатын, ұпай санайтын ойын', topics: ['Оқиғалар', 'Шарттар', 'Айнымалылар', 'Ұпай мен мүмкіндік', 'Нысандардың жанасуы', 'Кездейсоқ сандар', 'Кедергілер'] },
  { id: 4, title: 'Менің алғашқы толық ойыным', text: 'Мәзірі, деңгейі, дыбысы бар ойын шығарасың.', ready: true, pic: 'ship', color: '#D9562B', make: 'Достарыңа көрсететін дайын ойын', topics: ['Басты мәзір', 'Бірнеше деңгей', 'Таймер', 'Дыбыс', 'Жеңіс пен жеңіліс шарты', 'Сынау және түзету', 'Ойынды көрсету'] },
  { id: 5, title: 'Алғашқы құрылғыларым', text: 'Arduino UNO-ға сым жалғап, бағдаршам мен есікті іске қосасың.', ready: true, pic: 'door', color: '#14845C', make: '3D зертханада жинаған бағдаршам мен өзі ашылатын есік', topics: ['Arduino UNO-мен танысу', 'Сым жалғау', 'Бағдаршам', 'Батырмалы есік', 'Қашықтық датчигі', 'Лагерь куәлігі'] },
]
export const day1: Activity[] = [
  { id: 'live', title: 'Ортақ эфир', text: 'Мұғаліммен танысып, бүгінгі мақсатты анықтаймыз.', time: '10:00', minutes: 20, to: '/live/1', icon: 'radio' },
  { id: 'games', title: 'Ойын қалай жұмыс істейді?', text: 'Сахна, фон, спрайт және команда.', time: '10:20', minutes: 10, to: '/learn/games', icon: 'gamepad' },
  { id: 'graphics', title: 'Пиксель, пішін, түс', text: 'Сурет неден құралатынын көреміз.', time: '10:30', minutes: 7, to: '/learn/graphics', icon: 'shapes' },
  { id: 'tools', title: 'Сурет құралдары', text: 'Он төрт шағын жаттығу.', time: '10:37', minutes: 8, to: '/learn/tools', icon: 'brush' },
  { id: 'sprite', title: 'Менің кейіпкерім', text: 'Өз спрайтыңды саласың.', time: '10:45', minutes: 15, to: '/sprite', icon: 'smile' },
  { id: 'break', title: 'Үзіліс', text: 'Көз бен денені демалдырамыз.', time: '11:00', minutes: 10, to: '/break/1', icon: 'coffee' },
  { id: 'algorithms', title: 'Алгоритм деген не?', text: 'Команданың реті, цикл, қате түзету.', time: '11:10', minutes: 10, to: '/learn/algorithms', icon: 'list' },
  { id: 'levels', title: 'Бағдарламалау сынақтары', text: 'Кейіпкерің кристалл іздейді.', time: '11:20', minutes: 30, to: '/lab', icon: 'blocks' },
  { id: 'final', title: 'Соңғы тапсырма', text: 'Он екі сұрақ және күн қорытындысы.', time: '11:50', minutes: 10, to: '/quiz/1', icon: 'flag' },
]
const liveAgenda1 = [
  { min: '10:00', text: 'Сәлемдесеміз. Чатқа атың мен сүйікті ойыныңды жаз.' },
  { min: '10:04', text: 'Мұғалім екі ойынды көрсетеді. Не қозғалады, не қозғалмайды? Бірге табамыз.' },
  { min: '10:09', text: 'Қарлыкент оқиғасын тыңдаймыз. Кристалдар қайда кетті?' },
  { min: '10:13', text: 'Кейіпкеріңді ойлан: ол кім, қандай қабілеті бар? Қағазға шимайлап көр.' },
  { min: '10:18', text: 'Сұрақтар. Кейін әркім өз қарқынымен жалғастырады.' },
]
const A = (id: string, title: string, text: string, time: string, minutes: number, to: string, icon: Activity['icon']): Activity => ({ id, title, text, time, minutes, to, icon })
export const plans: Record<number, Activity[]> = {
  1: day1,
  2: [
    A('live2', 'Ортақ эфир', 'Бүгін салатын әлемді ойластырамыз.', '10:00', 20, '/live/2', 'radio'), A('bgs', 'Ойынның әлемі', 'Фон, қабат, алыс пен жақын.', '10:20', 10, '/learn/bgs', 'image'), A('world', 'Менің әлемім', 'Өз фоныңды саласың.', '10:30', 15, '/world', 'brush'),
    A('coords', 'Сахнаның мекенжайы', 'x пен y осьтері, орын және жылжу.', '10:45', 15, '/learn/coords', 'axes'), A('break2', 'Үзіліс', 'Көз бен денені демалдырамыз.', '11:00', 10, '/break/2', 'coffee'), A('keys', 'Пернемен басқару', 'Төрт перне, жылдамдық, өздігінен қозғалыс.', '11:10', 15, '/learn/keys', 'keyboard'),
    A('anim', 'Костюм мен анимация', 'Сурет қалай тіріледі?', '11:25', 5, '/learn/anim', 'film'), A('costume', 'Екінші костюм', 'Кейіпкеріңнің жүріп бара жатқан суреті.', '11:30', 5, '/costume', 'smile'), A('build2', 'Әлемімді тірілтемін', 'Кейіпкер, фон және қозғалыс бір ойында.', '11:35', 15, '/maker/my?day=2', 'wand'), A('final2', 'Соңғы тапсырма', 'Он бір сұрақ және күн қорытындысы.', '11:50', 10, '/quiz/2', 'flag')],
  3: [
    A('live3', 'Ортақ эфир', 'Ойынның ережесін бірге талдаймыз.', '10:00', 20, '/live/3', 'radio'), A('rules', 'Оқиға мен жанасу', 'Ойын неге жауап береді?', '10:20', 10, '/learn/rules', 'zap'), A('vars', 'Ұпай мен мүмкіндік', 'Айнымалы: аты бар сан.', '10:30', 15, '/learn/vars', 'heart'),
    A('chance', 'Кездейсоқтық пен кедергі', 'Қар жауғызып, қарсылас жасаймыз.', '10:45', 15, '/learn/chance', 'dice'), A('break3', 'Үзіліс', 'Көз бен денені демалдырамыз.', '11:00', 10, '/break/3', 'coffee'), A('ifs', 'Егер… болса', 'Жеңіс пен жеңіліс шарты.', '11:10', 15, '/learn/ifs', 'split'),
    A('build3', 'Ойыныма ереже қосамын', 'Ұпай, кедергі, жеңіс және жеңіліс.', '11:25', 25, '/maker/my?day=3', 'wand'), A('final3', 'Соңғы тапсырма', 'Он екі сұрақ және күн қорытындысы.', '11:50', 10, '/quiz/3', 'flag')],
  4: [
    A('live4', 'Ортақ эфир', 'Мерекеге қандай ойын апарамыз?', '10:00', 20, '/live/4', 'radio'), A('design', 'Ойынның жоспары', 'Мәзір, мақсат, ереже, соңы.', '10:20', 10, '/learn/design', 'plan'), A('stages', 'Деңгей мен таймер', 'Жаңа орын, жаңа қиындық, уақыт.', '10:30', 15, '/learn/stages', 'layers'),
    A('sounds', 'Дыбыс және ойынның соңы', 'Ойыншыға жауап беретін ойын.', '10:45', 15, '/learn/sounds', 'sound'), A('break4', 'Үзіліс', 'Көз бен денені демалдырамыз.', '11:00', 10, '/break/4', 'coffee'), A('testing', 'Сынаушылар мектебі', 'Төрт сынған ойынды жөндейміз.', '11:10', 15, '/learn/testing', 'bug'),
    A('build4', 'Ойынымды шығарамын', 'Мәзір, деңгейлер, таймер, дыбыс және көрсетілім.', '11:25', 25, '/maker/my?day=4', 'wand'), A('final4', 'Соңғы тапсырма', 'Он екі сұрақ және күн қорытындысы.', '11:50', 10, '/quiz/4', 'flag')],
  /** 5-күн – бір сағаттық танысу күні. Мақсаты – баланы нағыз UNO ұстап көруге қызықтыру */
  5: [
    A('live5', 'Ойындар көрмесі', 'Ойындарымызды көрсетіп, UNO-мен танысамыз.', '10:00', 10, '/live/5', 'radio'), A('uno', 'Arduino UNO-мен танысу', 'Кішкентай тақта заттарды қалай басқарады?', '10:10', 10, '/learn/uno', 'zap'),
    A('circuit', '3D зертхана', 'Алдымен төрт жоба, үлгерсең, тағы он бірі бар.', '10:20', 30, '/circuit', 'plug'), A('finale', 'Лагерьдің қорытындысы', 'Куәлігің және келесі қадам.', '10:50', 10, '/finale', 'flag')],
}
export interface LivePlan { agenda: { min: string; text: string }[]; warm: { title: string; yes: string; no: string; items: { id: string; t: string; ok: boolean }[] } }
export const live: Record<number, LivePlan> = {
  1: { agenda: liveAgenda1, warm: { title: 'Эфир күткенше: ойында не қозғалады?', yes: 'Қозғалады', no: 'Орнында тұрады', items: [{ id: 'rabbit', t: 'Қоян', ok: true }, { id: 'mountain', t: 'Тау', ok: false }, { id: 'ball', t: 'Доп', ok: true }, { id: 'house', t: 'Үй', ok: false }] } },
  2: { agenda: [{ min: '10:00', text: 'Кешегі кейіпкерлерді көрсетеміз. Кім қандай қабілет ойлап тапты?' }, { min: '10:05', text: 'Мұғалім екі ойынның фонын салыстырады. Қайсысында кейіпкер анық көрінеді?' }, { min: '10:10', text: '«Теңіз шайқасы» сияқты ойнаймыз: нүктені екі санмен табамыз.' }, { min: '10:15', text: 'Әлеміңді ойлан: ол жер қандай, күн бе, түн бе? Қағазға шимайлап көр.' }],
    warm: { title: 'Эфир күткенше: алыста не тұр?', yes: 'Алыста', no: 'Жақында', items: [{ id: 'mountain', t: 'Тау', ok: true }, { id: 'snowman', t: 'Аққала', ok: false }, { id: 'star', t: 'Жұлдыз', ok: true }, { id: 'mitten', t: 'Қолғап', ok: false }] } },
  3: { agenda: [{ min: '10:00', text: 'Кеше салған әлемдерімізді аралаймыз.' }, { min: '10:05', text: 'Мұғалім ережесі жоқ ойын көрсетеді. Неге жалықтырады?' }, { min: '10:10', text: '«Егер мен қол шапалақтасам…» ойынын ойнаймыз: кім шартты бұзбайды?' }, { min: '10:16', text: 'Өз ойыныңның ережесін бір сөйлеммен айт.' }],
    warm: { title: 'Эфир күткенше: ойыншыға не пайдалы?', yes: 'Пайдалы', no: 'Қауіпті', items: [{ id: 'crystal', t: 'Кристалл', ok: true }, { id: 'cloud', t: 'Боран', ok: false }, { id: 'heart', t: 'Жүрек', ok: true }, { id: 'rock', t: 'Тас', ok: false }] } },
  4: { agenda: [{ min: '10:00', text: 'Ойындарымызды бір минуттан көрсетеміз.' }, { min: '10:07', text: 'Мұғалім белгілі бір ойынның мәзірі мен деңгейлерін талдайды.' }, { min: '10:12', text: 'Жұппен: досыңның ойынына бір мақтау, бір кеңес айт.' }, { min: '10:17', text: 'Бүгінгі мақсат: ойынды досыңа беруге дайын ету.' }],
    warm: { title: 'Эфир күткенше: дайын ойынға не керек?', yes: 'Керек', no: 'Міндетті емес', items: [{ id: 'door', t: 'Келесі деңгейге жол', ok: true }, { id: 'heart', t: 'Мүмкіндік саны', ok: true }, { id: 'car', t: 'Қымбат көлік', ok: false }, { id: 'lamp', t: 'Түсінікті нұсқау', ok: true }] } },
  5: { agenda: [{ min: '10:00', text: 'Екі-үш ойынды бірге ойнаймыз. Авторы бір қызық жерін айтады.' }, { min: '10:04', text: 'Мұғалім нағыз Arduino UNO тақтасын камераға көрсетеді.' }, { min: '10:07', text: 'Үйден өзі қосылатын не өзі ашылатын зат тап. Ол нені сезеді?' }],
    warm: { title: 'Эфир күткенше: нені бағдарламамен басқаруға болады?', yes: 'Болады', no: 'Болмайды', items: [{ id: 'lamp', t: 'Шам', ok: true }, { id: 'rock', t: 'Тас', ok: false }, { id: 'door', t: 'Есік', ok: true }, { id: 'mitten', t: 'Қолғап', ok: false }] } },
}
export const lessons = {
  games: () => import('./day1/games').then((m) => m.games), graphics: () => import('./day1/graphics').then((m) => m.graphics), tools: () => import('./day1/tools').then((m) => m.tools), algorithms: () => import('./day1/algorithms').then((m) => m.algorithms),
  bgs: () => import('./day2/bgs').then((m) => m.bgs), coords: () => import('./day2/coords').then((m) => m.coords), keys: () => import('./day2/keys').then((m) => m.keys), anim: () => import('./day2/anim').then((m) => m.anim),
  rules: () => import('./day3/rules').then((m) => m.rules), vars: () => import('./day3/vars').then((m) => m.vars), chance: () => import('./day3/chance').then((m) => m.chance), ifs: () => import('./day3/ifs').then((m) => m.ifs),
  design: () => import('./day4/design').then((m) => m.design), stages: () => import('./day4/stages').then((m) => m.stages), sounds: () => import('./day4/sounds').then((m) => m.sounds), testing: () => import('./day4/testing').then((m) => m.testing),
  uno: () => import('./day5/uno').then((m) => m.uno),
}
export type LessonId = keyof typeof lessons
export const ready = days.filter((d) => d.ready).map((d) => d.id)
/** Бет қай күнге жатады: соңғы ашылған беттен күнді табамыз */
export const dayOf = (route: string | null): number | undefined => (route ? ready.find((n) => plans[n].some((a) => a.to === route || (a.id === 'levels' && route.startsWith('/lab')))) : undefined)
/** Үзілістен кейінгі сабақ */
export const after = (id: string): string => { const p = Object.values(plans).find((l) => l.some((a) => a.id === id)); return p?.[p.findIndex((a) => a.id === id) + 1]?.to ?? '/home' }
