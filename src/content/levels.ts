import type { Dir } from '@/engine/program/types'
import type { AgeGroup } from '@/app/types'
import { cropMap } from '@/engine/program/world'

export interface Level {
  id: number
  chapter: number
  title: string
  goal: string
  learned: string
  concept: 'command' | 'turn' | 'route' | 'loop' | 'debug' | 'optimize'
  map: string[]
  dir: Dir
  blocks: ('forward' | 'left' | 'right' | 'repeat')[]
  maxBlocks?: number
  needLoop?: boolean
  starter?: string
  /** Цикл керек деңгейлердің үлгі шешімі. Қалғандарының жолын BFS табады. */
  solution?: string
  /** 12–13 жасқа арналған үлкенірек карта */
  senior?: { map: string[]; solution?: string; maxBlocks?: number }
}
export interface Chapter { id: number; title: string; text: string; scene: 'field' | 'forest' | 'ice' | 'bridge' | 'lab' | 'palace' | 'peak' }

export const chapters: Chapter[] = [
  { id: 1, title: 'Алғашқы қадамдар', text: 'Кейіпкерің алғаш рет командаңды тыңдайды.', scene: 'field' },
  { id: 2, title: 'Қарлы орман', text: 'Оңға және солға бұрылып, шыршаларды айналып өт.', scene: 'forest' },
  { id: 3, title: 'Мұзды лабиринт', text: 'Жол көп, бірақ бәрі мәреге апармайды.', scene: 'ice' },
  { id: 4, title: 'Сиқырлы көпір', text: '«Қайтала» блогымен ұзын жолды қысқа жаз.', scene: 'bridge' },
  { id: 5, title: 'Бағдарламашының зертханасы', text: 'Дайын бағдарламаның қатесін тауып, түзет.', scene: 'lab' },
  { id: 6, title: 'Кристалдар сарайы', text: 'Барлық білгеніңді қосып, қаланың шамын жақ.', scene: 'palace' },
  { id: 7, title: 'Шың сынақтары', text: 'Қосымша деңгейлер. Қиынырағын қалайтындарға.', scene: 'peak' },
]

const F = ['forward'] as Level['blocks']
const M = ['forward', 'right', 'left'] as Level['blocks']
const A = ['forward', 'right', 'left', 'repeat'] as Level['blocks']

export const levels: Level[] = [
  // 1-тарау
  { id: 1, chapter: 1, title: 'Бір қадам', goal: 'Кейіпкерді бір торкөз алға жүргіз.', learned: 'Бір блок – бір команда. Компьютер оны дәл орындайды.', concept: 'command', dir: 1, blocks: F, map: ['TTTTT', 'TSF.T', 'TTTTT'] },
  { id: 2, chapter: 1, title: 'Екі қадам', goal: 'Мәре екі торкөз алыста. Екеуін де жүріп өт.', learned: 'Командалар жоғарыдан төмен қарай кезекпен орындалады.', concept: 'command', dir: 1, blocks: F, map: ['TTTTT', 'TS.FT', 'TTOTT'] },
  { id: 3, chapter: 1, title: 'Тауға қарай', goal: 'Жоғары қарап тұрған кейіпкерді үш қадамда мәреге жеткіз.', learned: '«Алға» деген сөз кейіпкер қарап тұрған жақты білдіреді.', concept: 'command', dir: 0, blocks: F, map: ['TTT', 'TFT', 'T.T', 'T.T', 'TST', 'TTT'] },
  { id: 4, chapter: 1, title: 'Бір блок артық', goal: 'Бағдарламада артық команда бар. Соны алып таста.', learned: 'Артық команда да нәтижені бұзады. Оны табу – бағдарламашының жұмысы.', concept: 'debug', dir: 1, blocks: F, starter: 'F4', map: ['TTTTTTT', 'TS..F.T', 'TTTTTTT'] },
  { id: 5, chapter: 1, title: 'Алғашқы кристалл', goal: 'Жолдағы кристалды алып, мәреге жет.', learned: 'Кейіпкер кристалл тұрған торкөзге басқанда, оны жинайды.', concept: 'command', dir: 1, blocks: F, map: ['TTTTTTT', 'TS.*.FT', 'TTTTTTT'], senior: { map: ['TTTTTTTTT', 'TS.*.*.FT', 'TTTTTTTTT'] } },
  // 2-тарау
  { id: 6, chapter: 2, title: 'Оңға бұрыл', goal: 'Екі торкөз жүр, оңға бұрыл, тағы екі торкөз жүр.', learned: 'Бұрылыс кейіпкерді жылжытпайды, тек бағытын өзгертеді.', concept: 'turn', dir: 1, blocks: M, map: ['TTTTT', 'TS..T', 'TTT.T', 'TTTFT', 'TTTTT'] },
  { id: 7, chapter: 2, title: 'Солға бұрыл', goal: 'Бұл жолы мәре жоғарыда. Қай жаққа бұрылу керек?', learned: 'Оңға бұрылу мен солға бұрылу кейіпкерді екі бөлек жаққа қаратады.', concept: 'turn', dir: 1, blocks: M, map: ['TTTTT', 'TTTFT', 'TTT.T', 'TS..T', 'TTTTT'] },
  { id: 8, chapter: 2, title: 'Бұрышты жол', goal: 'Төмен қарап тұрған кейіпкерді бұрыштан айналдырып өткіз.', learned: 'Кейіпкер төмен қараса, оның солы – сенің оң жағың.', concept: 'turn', dir: 2, blocks: M, map: ['TSTTTT', 'T.TTTT', 'T.TTTT', 'T...FT', 'TTTTTT'], senior: { map: ['TSTTTTTT', 'T.TTTTTT', 'T.TTTTTT', 'T.TTTTTT', 'T.TTTTTT', 'T.....FT', 'TTTTTTTT'] } },
  { id: 9, chapter: 2, title: 'Жолдағы шырша', goal: 'Алдыңда шырша тұр. Оны айналып өт.', learned: 'Бір мақсатқа апаратын жол бірнешеу болуы мүмкін.', concept: 'route', dir: 1, blocks: M, map: ['......', '.S.T.F', '......'] },
  { id: 10, chapter: 2, title: 'Бұралаң сүрлеу', goal: 'Бірнеше рет бұрылып, орманнан шық.', learned: 'Ұзын жолды кішкентай бөліктерге бөліп жоспарлау оңай.', concept: 'turn', dir: 1, blocks: M, map: ['TTTTTTT', 'TS..TTT', 'TTT.TTT', 'TTT...T', 'TTTTTFT'], senior: { map: ['TTTTTTTTT', 'TS..TTTTT', 'TTT.TTTTT', 'TTT...TTT', 'TTTTT.TTT', 'TTTTT..FT', 'TTTTTTTTT'] } },
  // 3-тарау
  { id: 11, chapter: 3, title: 'Екі жолдың бірі', goal: 'Бір жолды тас жауып тұр. Дұрысын таңда.', learned: 'Іске қоспай тұрып жолды көзбен тексеру уақыт үнемдейді.', concept: 'route', dir: 0, blocks: M, map: ['WWWWWWW', 'W.....W', 'W.WWW.W', 'WSWWWFW', 'W..O..W', 'WWWWWWW'] },
  { id: 12, chapter: 3, title: 'Тұйық', goal: 'Лабиринтте тұйық жол бар. Оған кірмей, мәреге жет.', learned: 'Мәреден кері қарай қарасаң, дұрыс жол тезірек табылады.', concept: 'route', dir: 1, blocks: M, map: ['WWWWWWW', 'WS...WW', 'WW.W.WW', 'WW.W..W', 'W..WW.W', 'WWWWWFW'] },
  { id: 13, chapter: 3, title: 'Қос кристалл', goal: 'Екі кристалды да жинап, мәреге жет.', learned: 'Мақсат екеу болса, алдымен жақынын ойла.', concept: 'route', dir: 1, blocks: M, map: ['OOOOOOO', 'OS.*.OO', 'OOOO.OO', 'OOOO*.F', 'OOOOOOO'], senior: { map: ['OOOOOOOOO', 'OS.*..OOO', 'OOOOO.OOO', 'OOO*...OO', 'OOOOOO.FO', 'OOOOOOOOO'] } },
  { id: 14, chapter: 3, title: 'Үш кристалл', goal: 'Үш кристалл үш бұрышта. Ешқайсысын қалдырма.', learned: 'Бағытты әр бұрылыстан кейін қайта тексеру керек.', concept: 'route', dir: 0, blocks: M, map: ['TTTTTTT', 'T*..*TT', 'T.TT.TT', 'TSTT.*T', 'TTTTTFT', 'TTTTTTT'] },
  { id: 15, chapter: 3, title: 'Ең қысқа жол', goal: 'Кристалды ал да, 12 блоктан асырмай мәреге жет.', learned: 'Екі дұрыс шешімнің қысқасы – тиімдірегі.', concept: 'optimize', dir: 1, blocks: M, maxBlocks: 12, map: ['S.....', '.OO.O.', '.O..*.', '.OO.O.', '.....F'] },
  // 4-тарау
  { id: 16, chapter: 4, title: 'Қайтала!', goal: '«Қайтала» блогымен төрт қадам жүр. Екі блок жеткілікті.', learned: 'Цикл – командаларды қайталайтын блок.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 2, needLoop: true, solution: '4(F)', map: ['WWWWWWW', 'WS...FW', 'WWWWWWW'] },
  { id: 17, chapter: 4, title: 'Алты қадам', goal: 'Алты қадамды екі блокпен жаз.', learned: 'Қайталау санын өзгертсең, жолдың ұзындығы өзгереді.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 2, needLoop: true, solution: '6(F)', map: ['WWWWWWWWW', 'WS.....FW', 'WWWWWWWWW'] },
  { id: 18, chapter: 4, title: 'Ұзын көпір', goal: 'Ұзын көпірден өтіп, соңында бұрыл. Бес блок жетеді.', learned: 'Циклдан кейін кәдімгі блоктарды жалғастыруға болады.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 5, needLoop: true, solution: '7(F) R F2', map: ['WWWWWWWWWW', 'WS.......W', 'WWWWWWWW.W', 'WWWWWWWWFW'] },
  { id: 19, chapter: 4, title: 'Мұз баспалдақ', goal: 'Әр баспалдақта бірдей қимыл бар. Соны тауып, қайтала.', learned: 'Цикл ішіне бірнеше команда сыяды. Олар бірге қайталанады.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 5, needLoop: true, solution: '3(F R F L)', map: ['WWWWWW', 'WS.WWW', 'WW..WW', 'WWW..W', 'WWWWFW', 'WWWWWW'], senior: { map: ['S.WWWW', 'W..WWW', 'WW..WW', 'WWW..W', 'WWWW..', 'WWWWWF'], solution: '5(F R F L)' } },
  { id: 20, chapter: 4, title: 'Шаршы айналма', goal: 'Көлді айналып, үш кристалды жинап, басталған жерге қайт.', learned: 'Шаршының төрт қабырғасы бірдей. Сондықтан төрт рет қайталаймыз.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 6, needLoop: true, solution: '4(F3 R)', map: ['X..*', '.WW.', '.WW.', '*..*'] },
  // 5-тарау
  { id: 21, chapter: 5, title: 'Жоғалған команда', goal: 'Бір блок түсіп қалған. Қай жерде екенін тап.', learned: 'Қадамдап іске қоссаң, қате қай жерде екенін бірден көресің.', concept: 'debug', dir: 1, blocks: M, starter: 'F2 R F3', map: ['TTTTTT', 'TS..TT', 'TTT.TT', 'TTT.FT', 'TTTTTT'] },
  { id: 22, chapter: 5, title: 'Артық бұрылыс', goal: 'Кейіпкер екі рет бұрылып кетеді. Артығын алып таста.', learned: 'Екі рет оңға бұрылса, кейіпкер кері қарап қалады.', concept: 'debug', dir: 1, blocks: M, starter: 'F3 R2 F2', map: ['OOOOOO', 'OS...O', 'OOOO.O', 'OOOOFO', 'OOOOOO'] },
  { id: 23, chapter: 5, title: 'Теріс бұрылған', goal: 'Бір бұрылыс қате жаққа қойылған. Дұрыстап ауыстыр.', learned: 'Қате команданы өшіріп, орнына дұрысын қою да – жөндеу.', concept: 'debug', dir: 1, blocks: M, starter: 'F3 R F2', map: ['TTTTTT', 'TTTTFT', 'TTTT.T', 'TS...T', 'TTTTTT'] },
  { id: 24, chapter: 5, title: 'Саны дұрыс па?', goal: 'Цикл жұмыс істейді, бірақ саны аз. Дұрыс санын қой.', learned: 'Циклдың қатесі көбіне оның санында болады.', concept: 'debug', dir: 1, blocks: A, maxBlocks: 2, starter: '3(F)', solution: '5(F)', map: ['WWWWWWWW', 'WS..*.FW', 'WWWWWWWW'] },
  { id: 25, chapter: 5, title: 'Орны ауысқан', goal: 'Блоктардың бәрі керек, бірақ екеуінің орны ауысып кеткен.', learned: 'Командалар бірдей болса да, реті басқа болса, нәтиже де басқа.', concept: 'debug', dir: 1, blocks: M, starter: 'R F F L F2 R F', map: ['TTTTTT', 'TS.TTT', 'TT..*T', 'TTTTFT', 'TTTTTT'] },
  // 6-тарау
  { id: 26, chapter: 6, title: 'Орманнан шығу', goal: 'Тұйыққа кірмей, сарай қақпасына жет.', learned: 'Сен ұзын жолды өзің жоспарлай аласың.', concept: 'route', dir: 1, blocks: A, map: ['TTTTTTTT', 'TS.T..FT', 'TT.T.TTT', 'TT...TTT', 'TTT.TTTT', 'TTTTTTTT'] },
  { id: 27, chapter: 6, title: 'Сарай кристалдары', goal: 'Сарайдағы барлық кристалды жина.', learned: 'Барлық нысанды айналып өтетін жол құрастырдың.', concept: 'route', dir: 0, blocks: A, map: ['TTTTTTT', 'T*...*T', 'T.TTT.T', 'TSTTT*T', 'TTTF..T', 'TTTTTTT'], senior: { map: ['TTTTTTTT', 'T*....*T', 'T.TTTT.T', 'T.T*...T', 'TSTTTT.T', 'TTF.*..T', 'TTTTTTTT'] } },
  { id: 28, chapter: 6, title: 'Қайталанған лабиринт', goal: 'Лабиринттің өрнегін тап та, 7 блокпен өт.', learned: 'Үлкен есептің ішінен қайталанған бөлікті көре білдің.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 7, needLoop: true, solution: '3(F2 R F2 L)', map: ['TTTTTTTTT', 'TS..TTTTT', 'TTT.TTTTT', 'TTT...TTT', 'TTTTT.TTT', 'TTTTT...T', 'TTTTTTT.T', 'TTTTTTTFT', 'TTTTTTTTT'] },
  { id: 29, chapter: 6, title: 'Жеті блок', goal: 'Мұзайдынды айналып шық. Бар болғаны 7 блок бар.', learned: 'Циклдың ішіне цикл салып, бағдарламаны одан да қысқарттың.', concept: 'optimize', dir: 1, blocks: A, maxBlocks: 7, needLoop: true, solution: '2(4(F) R F2 R)', map: ['X...*', '.WWW.', '*...*'] },
  { id: 30, chapter: 6, title: 'Қаланың шамдары', goal: 'Қар ұлпасы тәрізді жолмен жүріп, соңғы төрт кристалды жина.', learned: 'Сен қаланың жарығын қайтардың! Команда, бұрылыс, цикл – бәрі қолыңнан келеді.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 10, needLoop: true, solution: '4(3(F) R F L F R)', map: ['WX..*W', '*.WW..', '.WWWW.', '.WWWW.', '..WW.*', 'W*...W'] },
  // Қосымша
  { id: 31, chapter: 7, title: 'Ұзақ сапар', goal: 'Жеті бұрылысы бар жолды қатесіз өт.', learned: 'Ұзын бағдарламаны бөлік-бөлік сынап жазған сенімді.', concept: 'route', dir: 1, blocks: A, map: ['S..TTTTTTT', 'TT.TT...TT', 'TT.TT.T.TT', 'TT....T.TT', 'TTTTTTT.TT', 'TT......TT', 'TT.TTTTTTT', 'TT......FT'] },
  { id: 32, chapter: 7, title: 'Бес кристалл', goal: 'Бес кристалды өзің таңдаған ретпен жина.', learned: 'Жинау ретін өзгертсең, жол қысқаруы мүмкін.', concept: 'route', dir: 1, blocks: A, map: ['S..*..', '.OO.O.', '*.O..*', '.O..O.', '.*O..F', '..OO*.'] },
  { id: 33, chapter: 7, title: 'Шыңға өрлеу', goal: 'Бес баспалдақпен жоғары көтеріл. Бес блок жетеді.', learned: 'Жоғары баспалдақта бұрылыстардың реті керісінше болады.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 5, needLoop: true, solution: '5(F L F R)', map: ['WWWWWF', 'WWWW..', 'WWW*.W', 'WW..WW', 'W*.WWW', 'S.WWWW'] },
  { id: 34, chapter: 7, title: 'Екі қате', goal: 'Бұл бағдарламада екі қате бар. Екеуін де түзет.', learned: 'Бір қатені түзеткен соң, қайта сынап, келесісін ізде.', concept: 'debug', dir: 1, blocks: A, starter: 'F3 R F2 L F2 L F2 L F3', map: ['TTTTTTTT', 'TS...TTT', 'TTTT.TTT', 'TT...TTT', 'TT.TTTTT', 'TT....FT', 'TTTTTTTT'] },
  { id: 35, chapter: 7, title: 'Алып баспалдақ', goal: 'Баспалдағы үлкен жолды 7 блокпен өт.', learned: 'Ішкі цикл қадамды, сыртқы цикл баспалдақты қайталайды.', concept: 'loop', dir: 1, blocks: A, maxBlocks: 7, needLoop: true, solution: '2(3(F) R F2 L)', map: ['WWWWWWWWW', 'WS..*WWWW', 'WWWW.WWWW', 'WWWW*..*W', 'WWWWWWW.W', 'WWWWWWWFW', 'WWWWWWWWW'] },
  { id: 36, chapter: 7, title: 'Қамал қабырғасы', goal: 'Қабырғаға шығып-түсіп, үш кристалды 13 блокпен жина.', learned: 'Ұзын өрнек екі-ақ рет қайталанса да, цикл көп блок үнемдейді.', concept: 'optimize', dir: 1, blocks: A, maxBlocks: 13, needLoop: true, solution: '2(F2 L F2 R F2 R F2 L)', map: ['WW.*.W.*.', 'WW.W.W.W.', 'S....*.WF'] },
  { id: 37, chapter: 7, title: 'Алыс кристалдар', goal: 'Төрт кристалл төрт жақта. Кері қайту да керек болады.', learned: 'Кейде тұйыққа кіріп, кері шығу – дұрыс жоспар.', concept: 'route', dir: 2, blocks: A, map: ['S.T*..T*', 'T.TTT.T.', 'T.....T.', 'TTT.TTT.', '*...TT..', 'TT.TTT.T', 'TT......', 'TTTT*TTF'] },
  { id: 38, chapter: 7, title: 'Адасқан цикл', goal: 'Циклдың ішіндегі бір бұрылыс қате. Соны тап.', learned: 'Циклдағы бір қате әр айналымда қайталанады.', concept: 'debug', dir: 1, blocks: A, maxBlocks: 5, starter: '4(F R F R)', solution: '4(F R F L)', map: ['S.WWW', 'W..WW', 'WW.*W', 'WWW..', 'WWWWF'] },
  { id: 39, chapter: 7, title: 'Мұз гүлі', goal: 'Гүл тәрізді жолды 9 блокпен айналып шық.', learned: 'Күрделі пішін де бір өрнектің бұрылып қайталануынан тұрады.', concept: 'optimize', dir: 1, blocks: A, maxBlocks: 9, needLoop: true, solution: '4(F2 R F L F2 R)', map: ['WX..WW', 'W.W..*', '..WWW.', '.WWW..', '*..W.W', 'WW..*W'] },
  { id: 40, chapter: 7, title: 'Алып қар ұлпасы', goal: 'Ең үлкен қар ұлпасын 10 блокпен айналып шық.', learned: 'Сен ең қиын деңгейден өттің! Енді өз деңгейіңді жасап көр.', concept: 'optimize', dir: 1, blocks: A, maxBlocks: 10, needLoop: true, solution: '4(4(F) R F2 L F R)', map: ['WWX...*W', '*..WWW.W', '.WWWWW..', '.WWWWWW.', '.WWWWWW.', '..WWWWW.', 'W.WWW..*', 'W*....WW'] },
]

export const levelById = (id: number) => levels.find((l) => l.id === id)
export const targetFor: Record<AgeGroup, number> = { '7-9': 15, '10-11': 22, '12-13': 30 }

/** Жасқа сай карта: 7–9 – қиылған ірі карта, 12–13 – үлкен нұсқа. */
export function levelFor(l: Level, age: AgeGroup): Level {
  if (age === '7-9') return { ...l, map: cropMap(l.map) }
  if (age === '12-13' && l.senior) return { ...l, ...l.senior }
  return l
}
