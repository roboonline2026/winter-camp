import type { Lesson } from '@/engine/lesson/types'

export const games: Lesson = {
  id: 'games', title: 'Ойын қалай жұмыс істейді?', intro: 'Сахна, фон, спрайт және команда',
  next: { to: '/learn/graphics', label: 'Сурет әлеміне өту' },
  steps: [
    { id: 'story', title: 'Қарлы қазына', narration: 'g-story', demonstration: 'story', requiredAction: { kind: 'watch' }, hints: [], successMessage: 'Саяхат басталды!', errorMessage: '', reward: { xp: 5 } },
    { id: 'parts', title: 'Ойынның бөліктері', narration: 'g-parts', demonstration: 'parts', requiredAction: { kind: 'watch' }, hints: [], successMessage: 'Енді ойынның ішін көре аласың.', errorMessage: '', reward: { xp: 5 } },
    { id: 'lab', title: 'Сегіз зат, сегіз команда', narration: 'g-lab', requiredAction: { kind: 'object-lab', min: 5 }, hints: ['Суреттің үстін бассаң, оның командалары көрінеді.', 'Әлі баспаған заттардың жиегі ақ болып тұр.'], successMessage: 'Байқадың ба: әр зат өз командасын ғана орындайды.', errorMessage: 'Тағы бірнеше затты басып көр.', reward: { xp: 10 } },
    { id: 'rules', title: 'Ойын ережесі', narration: 'g-rules', demonstration: 'rules', requiredAction: { kind: 'watch' }, hints: [], successMessage: 'Ереже ойынды қызық етеді.', errorMessage: '', reward: { xp: 5 } },
    { id: 'rules-quiz', title: 'Ережені ойлан', narration: 'g-think', requiredAction: { kind: 'choice', question: 'Ойынға «Кристалға тисең, 1 ұпай қосылады» деген ереже қостық. Қоян үш кристалға тиді. Не болады?', correct: 'b', options: [
      { id: 'a', text: 'Қоян жоғалып кетеді', why: 'Ережеде жоғалу туралы ештеңе айтылмаған. Компьютер тек жазылғанды орындайды.' },
      { id: 'b', text: 'Ұпай саны 3 болады', why: 'Әр кристалл 1 ұпай қосады: 1 + 1 + 1 = 3.' },
      { id: 'c', text: 'Фон ауысады', why: 'Фонды ауыстыратын ереже жоқ. Оны бөлек жазу керек болар еді.' }] },
      hints: ['Ережені қайта оқы: бір тиген сайын қанша ұпай?', 'Үш рет біреуден қосып көр.'], successMessage: 'Дұрыс! Сен ережені компьютер сияқты оқыдың.', errorMessage: 'Ережеде дәл не жазылғанын қайта қара.', reward: { xp: 10 } },
    { id: 'sprite', title: 'Спрайт деген не?', narration: 'g-sprite', demonstration: 'sprite-bg', requiredAction: { kind: 'watch' }, hints: [], successMessage: 'Спрайт – жеке басқарылатын нысан.', errorMessage: '', reward: { xp: 5 } },
    { id: 'find', title: 'Спрайттарды тап', narration: 'g-find', requiredAction: { kind: 'find-sprites' }, hints: ['Қозғалып тұрған заттарға назар аудар.', 'Аспанға да, көлге де қара.'], successMessage: 'Төрт спрайттың бәрін таптың!', errorMessage: 'Бұл – фонның бөлігі. Ол қозғалмайды.', reward: { xp: 10 } },
    { id: 'sort', title: 'Спрайт па, фон ба?', narration: 'g-sort', requiredAction: { kind: 'classify', bins: [{ id: 's', title: 'Спрайт' }, { id: 'b', title: 'Фон' }], items: [
      { id: '1', text: 'Перне басқанда жүретін қоян', pic: 'rabbit', bin: 's', why: 'Қоян команда алып, өзі қозғалады. Демек, ол – спрайт.' },
      { id: '2', text: 'Алыста тұрған, ешқашан өзгермейтін тау', pic: 'mountain', bin: 'b', why: 'Тауға ешқандай команда берілмейді. Ол – фон.' },
      { id: '3', text: 'Тигенде жоғалып кететін кристалл', pic: 'crystal', bin: 's', why: 'Кристалл тиген кезде жоғалады. Оған жеке команда жазылған.' },
      { id: '4', text: 'Кілт тапқанда ашылатын есік', pic: 'door', bin: 's', why: 'Есік ашылады, демек ол бөлек басқарылады.' },
      { id: '5', text: 'Суреттің түбіне салынған шырша', pic: 'tree', bin: 'b', why: 'Бұл шырша фонмен бірге салынған, жеке қозғалмайды.' },
      { id: '6', text: 'Жел соққанда тербелетін шырша', pic: 'tree', bin: 's', why: 'Суреті бірдей болса да, бұл шырша командамен тербеледі.' }] },
      hints: ['Өзіңнен сұра: бұл затқа бөлек команда беріле ме?', 'Қозғалса, жоғалса, ашылса – спрайт.'], successMessage: 'Керемет! Енді спрайтты фоннан айыра аласың.', errorMessage: 'Бұл зат өзгере ме, әлде әрқашан орнында тұра ма?', reward: { xp: 15 } },
    { id: 'costume', title: 'Костюм ауыстыру', narration: 'g-costume', demonstration: 'costumes', requiredAction: { kind: 'costume', min: 6 }, hints: ['«Келесі костюм» батырмасын бірнеше рет бас.', 'Тезірек бассаң, қозғалыс табиғи көрінеді.'], successMessage: 'Анимация осылай жасалады: суреттер тез алмасады.', errorMessage: 'Тағы бірнеше рет ауыстыр.', reward: { xp: 10 } },
    { id: 'match', title: 'Сөздер сандығы', narration: 'g-match', requiredAction: { kind: 'match', pairs: [
      { a: 'Сахна', b: 'Ойын өтетін алаң' }, { a: 'Фон', b: 'Арттағы қозғалмайтын сурет' }, { a: 'Спрайт', b: 'Жеке басқарылатын нысан' },
      { a: 'Костюм', b: 'Спрайттың бір көрінісі' }, { a: 'Команда', b: 'Орындалатын бір нұсқау' }] },
      hints: ['Өзің анық білетін сөзден баста.', 'Костюм – киім сияқты: спрайт сол, көрінісі басқа.'], successMessage: 'Бес жаңа сөз сенікі!', errorMessage: 'Бұл екеуі жұп емес. Мағынасын қайта оқы.', reward: { xp: 15, crystals: 2 } },
    { id: 'mix', title: 'Өз шағын ойының', narration: 'g-mix', requiredAction: { kind: 'mix' }, hints: ['Әр қатардан бір-бірден таңда да, «Іске қосу» батырмасын бас.', 'Енді бір ғана нәрсені өзгертіп, қайта іске қос. Не өзгерді?'], successMessage: 'Фон, спрайт және команда: үшеуі бірігіп, ойын болды.', errorMessage: 'Тағы бір нұсқасын құрастыр.', reward: { xp: 10 } },
  ],
}
