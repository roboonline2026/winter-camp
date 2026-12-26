/**
 * Genius Lab курстары туралы жарнама мәтіні. Тек осы файлды өзгертсеңіз болғаны.
 * Бос қалған жол бетте көрсетілмейді. Мазмұны START және PRO ұсыныстарынан алынған.
 */
export const offer = {
  /** Мысалы: 'https://wa.me/7…' немесе 'https://instagram.com/…'. Тек https:// сілтеме */
  contactUrl: '',
  contactLabel: 'Genius Lab-қа жазу',
  /** Лагерьге қатысқандарға арналған жеңілдік, бар болса */
  discount: '',
}
export interface Course { id: 'START' | 'PRO'; ages: string; lessons: number; title: string; text: string; end: string; kit: string; price: string; color: string }
export const courses: Course[] = [
  { id: 'START', ages: '7–10 жас', lessons: 10, title: 'Ойыннан алғашқы роботқа дейін', text: 'Scratch және LEGO WeDo. Бала өз қолымен мотор мен датчигі бар робот құрастырады.', end: 'Соңында өз роботын іске қосып, қалай жұмыс істейтінін түсіндіреді.', kit: 'LEGO WeDo жинағы, зертхана күнделігі және жұмыс төсеніші беріледі.', price: '', color: '#14845C' },
  { id: 'PRO', ages: '8–13 жас', lessons: 30, title: 'Ойыннан нағыз құрылғыға дейін', text: 'Scratch, LEGO WeDo және Arduino. Алғашқы он сабағы START бағдарламасын қамтиды.', end: 'Бағдаршамнан бастап, карта мен PIN-код арқылы ашылатын есікке дейін өз қолымен жинайды.', kit: 'WeDo жинағына Arduino UNO жинағы қосылады.', price: '', color: '#1F41BC' },
]
export interface Teaser { id: string; title: string; text: string; course: Course['id']; lesson: number; icon: 'fan' | 'car' | 'crane' | 'bot' | 'clap' | 'weather' | 'grid' | 'card' }
/** Курстағы нақты жобалар. Мұнда тек аты мен қызығы айтылады, қалай жасалатыны курста */
export const teasers: Teaser[] = [
  { id: 'racer', title: 'Жарыс көлігі', text: 'Тісті доңғалақ көлікті қалай жылдамдатады?', course: 'START', lesson: 6, icon: 'car' },
  { id: 'crane', title: 'Жүк көтергіш', text: 'Кішкентай мотор ауыр жүкті қалай көтереді?', course: 'START', lesson: 7, icon: 'crane' },
  { id: 'own', title: 'Өз роботым', text: 'Нұсқаулықсыз, өзің ойлап тапқан робот.', course: 'START', lesson: 10, icon: 'bot' },
  { id: 'clap', title: 'Шапалақпен жанатын шам', text: 'Қосқышты баспайсың. Шапалақтасаң болды.', course: 'PRO', lesson: 17, icon: 'clap' },
  { id: 'weather', title: 'Шағын метеостанция', text: 'Бөлмеңнің ауа райын өзің өлшейсің.', course: 'PRO', lesson: 18, icon: 'weather' },
  { id: 'board', title: 'Электрондық табло', text: 'Алпыс төрт нүктеден қозғалатын сурет.', course: 'PRO', lesson: 22, icon: 'grid' },
  { id: 'card', title: 'Картамен ашылатын есік', text: 'Есік тек сенің картаңды таниды.', course: 'PRO', lesson: 27, icon: 'card' },
]
export const suggest = (age?: string): Course['id'] => (age === '7-9' ? 'START' : 'PRO')
export const parentMessage = (o: { nickname?: string; course: Course['id']; picks: string[] }) => `Сәлеметсіз бе! Балам Genius Lab қысқы лагерін аяқтады. ${o.course} курсы туралы толығырақ білгім келеді.${o.picks.length ? ` Балама ұнаған жобалар: ${teasers.filter((t) => o.picks.includes(t.id)).map((t) => t.title.toLowerCase()).join(', ')}.` : ''}`
