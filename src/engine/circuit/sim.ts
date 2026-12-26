import type { Cfg, Env, LabId, Out } from './types'

export const start: Cfg = { period: 1, red: 1, yellow: 1, green: 1, angle: 20, limit: 5, tone: 100, cr: 0, cg: 0, cb: 0, n1: 1, n2: 1, n3: 1, n4: 1, hold: 1, add: 2, dark: 0, stop: 5, hot: 40, walk: 1 }
export const idle: Out = { led: 0, r: false, y: false, g: false, angle: 0, rgb: [0, 0, 0], tone: 0, text: '' }
export const OPEN_FOR = 3, CROSS = 3.6
export const NOTES = ['До', 'Ре', 'Ми', 'Фа', 'Соль', 'Ля', 'Си', 'До²'], HZ = [262, 294, 330, 349, 392, 440, 494, 523]
const since = (e: Env) => (e.press === null || e.t < e.press ? Infinity : e.t - e.press), notes = (c: Cfg) => [c.n1, c.n2, c.n3, c.n4]

/** Бағдарламаның осы сәттегі шығысы */
export function output(lab: LabId, c: Cfg, e: Env): Out {
  const o: Out = { ...idle }, s = since(e), t = e.t
  if (lab === 'lamp') o.led = t % (c.period * 2) < c.period ? 1 : 0
  if (lab === 'traffic') { const k = t % (c.red + c.yellow * 2 + c.green); if (k < c.red) o.r = true; else if (k < c.red + c.yellow) o.y = true; else if (k < c.red + c.yellow + c.green) o.g = true; else o.y = true }
  if (lab === 'door') o.angle = s < OPEN_FOR ? c.angle : 0
  if (lab === 'auto') o.angle = e.x < c.limit ? 90 : 0
  if (lab === 'bell') o.tone = s < 0.6 ? c.tone : 0
  if (lab === 'dimmer') o.led = e.x / 100
  if (lab === 'street') o.led = e.x < c.dark ? 1 : 0
  if (lab === 'rgb') o.rgb = [c.cr, c.cg, c.cb]
  if (lab === 'melody') { const k = t % 2.6, i = Math.floor(k / 0.4); if (i < 4 && k % 0.4 < 0.34) o.tone = HZ[notes(c)[i] - 1] }
  if (lab === 'reaction') o.led = t >= e.wait && (e.press === null || e.press < e.wait) ? 1 : 0
  if (lab === 'alarm') o.tone = s < c.hold ? (s % 0.4 < 0.2 ? 900 : 1300) : 0
  if (lab === 'counter') o.text = String(e.count * c.add)
  if (lab === 'parking') { const gap = 0.08 + e.x / 140; o.tone = e.x < c.stop && t % (0.1 + gap) < 0.1 ? 1000 : 0 }
  if (lab === 'thermo') { o.r = e.x >= c.hot; o.g = !o.r }
  if (lab === 'crossing') { if (s < 1) o.y = true; else if (s < 1 + c.walk) { o.r = true; o.tone = s % 0.5 < 0.12 ? 1200 : 0 } else o.g = true }
  return o
}
/** Бала нені байқады: екі жағдайды да көрсетуі керек жобаларға */
export type Seen = Set<'low' | 'high'>
/** true – тапсырма орындалды, жазу – кеңес, null – әлі ерте */
export function judge(lab: LabId, c: Cfg, e: Env, seen: Seen): true | string | null {
  const s = since(e), t = e.t, o = output(lab, c, e), pressed = e.press !== null && s !== Infinity
  const both = () => (seen.has('low') && seen.has('high') ? true : null)
  switch (lab) {
    case 'lamp': return t > c.period * 4 || null
    case 'traffic': if (t <= c.red + c.green + c.yellow * 2 - 0.1) return null
      return c.red < 3 ? 'Қызыл тым тез сөнді. Адамдар жолдан өтіп үлгеруі керек: кемінде 3 секунд қой.' : c.green < 3 ? 'Жасыл тым қысқа, көлік өтіп үлгермейді. Кемінде 3 секунд қой.' : c.yellow > 2 ? 'Сары тек ескертеді. Оған 1 не 2 секунд жетеді.' : true
    case 'door': return !pressed || s <= 1.4 ? null : c.angle < 70 ? 'Есік сәл ғана ашылды, кейіпкерің сыймайды. Бұрышты үлкейт.' : true
    case 'auto': if (e.x >= 85) { if (o.angle) return 'Ешкім жақын болмаса да, есік ашық тұр. Қашықтықты азайт.'; seen.add('low') }
      if (e.x <= 20 && !o.angle) return 'Кейіпкерің есікке тірелді, бірақ есік ашылмады. Қашықтықты үлкейт.'
      if (e.x <= 25 && o.angle) seen.add('high'); return both()
    case 'bell': return !pressed || s < 0.7 ? null : c.tone < 500 ? 'Үні тым жуан, алыстан естілмейді. Жиілікті көтер.' : c.tone > 1500 ? 'Үні тым шіңкілдек, құлаққа жағымсыз. Жиілікті түсір.' : true
    case 'dimmer': if (e.x <= 10) seen.add('low'); if (e.x >= 90) seen.add('high'); return both()
    case 'street': if (e.x >= 85) { if (o.led) return 'Күн жарық, ал шам бекер жанып тұр. Шекті азайт.'; seen.add('low') }
      if (e.x <= 15) { if (!o.led) return 'Қараңғы түсті, бірақ шам жанбады. Шекті үлкейт.'; seen.add('high') } return both()
    case 'rgb': return !(c.cr + c.cg + c.cb) ? null : c.cg > 60 ? 'Күлгінге жасыл керек емес. Жасылды азайт.' : c.cr < 150 && c.cb < 150 ? 'Күлгін шығу үшін қызыл мен көкті көбірек қос.' : c.cr < 150 ? 'Енді қызылды көбейт.' : c.cb < 150 ? 'Енді көкті көбейт.' : true
    case 'melody': return t < 2 ? null : notes(c).every((n, i, a) => !i || n > a[i - 1]) || 'Әуен баспалдақпен көтерілуі керек: әр нота алдыңғысынан жоғары болсын.'
    case 'reaction': return e.press === null ? null : e.press < e.wait ? 'Ерте басып қойдың. Шамның жанғанын күт те, қайта бастап көр.' : true
    case 'alarm': return !pressed ? null : s >= c.hold && c.hold < 3 ? 'Дабыл тез өшіп қалды, ешкім естіген жоқ. Кемінде 3 секунд қой.' : s > 2.8 && c.hold >= 3 ? true : null
    case 'counter': return !e.count ? null : c.add !== 1 ? (e.count >= 2 ? `${e.count} рет бастың, ал таблода ${e.count * c.add} тұр. Әр басқанда неше қосылуы керек?` : null) : e.count >= 5 || null
    case 'parking': if (e.x >= 130) { if (e.x < c.stop) return 'Көлік алыста, ал дабыл бекер қағып тұр. Қашықтықты азайт.'; seen.add('low') }
      if (e.x <= 25) { if (e.x >= c.stop) return 'Көлік датчикке тіреле жаздады, бірақ дабыл жоқ. Қашықтықты үлкейт.'; seen.add('high') } return both()
    case 'thermo': if (e.x <= 22) { if (o.r) return 'Бұл салқын ауа, ал қызыл шам жанып тұр. Шекті көтер.'; seen.add('low') }
      if (e.x >= 35) { if (!o.r) return 'Іші ысып кетті, бірақ қызыл шам жанбады. Шекті түсір.'; seen.add('high') } return both()
    case 'crossing': return !pressed || s < 1 + Math.min(c.walk, 3.8) ? null : c.walk < 4 ? 'Кейіпкерің жолдың ортасында қалды. Қызылға көбірек уақыт бер.' : true
  }
}
/** Сахнадағы кейіпкердің орны [x, z] */
export function heroAt(lab: LabId, c: Cfg, e: Env): [number, number] {
  const o = output(lab, c, e), s = since(e)
  if (lab === 'door') return [0, o.angle >= 70 ? -13 : -5.2]
  if (lab === 'auto') return [0, o.angle && e.x <= 10 ? -13 : -8.6 + ((e.x - 10) / 90) * 4.6]
  if (lab === 'alarm') return [s === Infinity ? -5 : -5 + 11 * Math.min(1, s / 2.4), -10.5]
  if (lab === 'crossing') return [3, s === Infinity ? -7.4 : -7.4 - 5.8 * Math.max(0, Math.min(1, Math.min(s - 1, c.walk) / CROSS))]
  return [0, -5.2]
}
/** Экран оқырманына да, балаға да түсінікті күй */
export function status(lab: LabId, c: Cfg, e: Env): string {
  const o = output(lab, c, e), s = since(e), light = o.r ? 'Қызыл жанып тұр' : o.g ? 'Жасыл жанып тұр' : 'Сары жанып тұр'
  switch (lab) {
    case 'lamp': case 'street': return o.led ? 'Шам жанып тұр' : 'Шам сөніп тұр'
    case 'traffic': case 'crossing': return light
    case 'door': case 'auto': return o.angle ? `Есік ${o.angle}° ашық` : 'Есік жабық'
    case 'bell': return o.tone ? 'Қоңырау соғылып тұр' : 'Қоңырау үнсіз'
    case 'dimmer': return `Жарық ${Math.round(o.led * 100)}%`
    case 'rgb': return `Қызыл ${c.cr}, жасыл ${c.cg}, көк ${c.cb}`
    case 'melody': return 'Әуен ойнап тұр'
    case 'reaction': return e.press === null ? (o.led ? 'Бас!' : 'Күт…') : e.press < e.wait ? 'Ерте' : `${(e.press - e.wait).toFixed(2).replace('.', ',')} с`
    case 'alarm': return s < c.hold ? 'Дабыл қағылды!' : 'Тыныш'
    case 'counter': return `Таблода ${o.text}`
    case 'parking': return e.x < c.stop ? 'Дабыл қағып тұр' : 'Жол бос'
    case 'thermo': return `${e.x}°, ${o.r ? 'қызыл' : 'жасыл'} жанып тұр`
  }
}
const setup = (...l: string[]) => `void setup() {\n${l.map((x) => `  ${x}\n`).join('')}}\n\n`, loop = (...l: string[]) => `void loop() {\n${l.map((x) => `  ${x}\n`).join('')}}`
const out = (p: number | string) => `pinMode(${p}, OUTPUT);`, hi = (p: number) => `digitalWrite(${p}, HIGH);`, lo = (p: number) => `digitalWrite(${p}, LOW);`, key = 'pinMode(2, INPUT_PULLUP);'
const cm = ['digitalWrite(7, LOW);', 'delayMicroseconds(2);', 'digitalWrite(7, HIGH);', 'delayMicroseconds(10);', 'digitalWrite(7, LOW);', 'long us = pulseIn(6, HIGH, 30000);', 'int cm = us / 58;']
/** Дәл осы жобаның нақты Arduino коды */
export function code(lab: LabId, c: Cfg): string {
  switch (lab) {
    case 'lamp': return setup(out(13)) + loop(hi(13), `delay(${c.period * 1000});`, lo(13), `delay(${c.period * 1000});`)
    case 'traffic': return 'int red = 10, yellow = 9, green = 8;\n\n' + setup(out('red'), out('yellow'), out('green')) + 'void light(int pin, int ms) {\n  digitalWrite(pin, HIGH);\n  delay(ms);\n  digitalWrite(pin, LOW);\n}\n\n' + loop(`light(red, ${c.red * 1000});`, `light(yellow, ${c.yellow * 1000});`, `light(green, ${c.green * 1000});`, `light(yellow, ${c.yellow * 1000});`)
    case 'door': return '#include <Servo.h>\nServo door;\n\n' + setup('door.attach(9);', 'door.write(0);', key) + loop('if (digitalRead(2) == LOW) {', `  door.write(${c.angle});`, `  delay(${OPEN_FOR * 1000});`, '  door.write(0);', '}')
    case 'auto': return '#include <Servo.h>\nServo door;\n\n' + setup('door.attach(9);', out(7), 'pinMode(6, INPUT);') + loop(...cm, `if (cm > 0 && cm < ${c.limit}) door.write(90);`, 'else door.write(0);', 'delay(60);')
    case 'bell': return setup(out(8), key) + loop('if (digitalRead(2) == LOW) {', `  tone(8, ${c.tone}, 600);`, '  delay(600);', '}')
    case 'dimmer': return setup(out(9)) + loop('int knob = analogRead(A0);      // 0 … 1023', 'analogWrite(9, knob / 4);       // 0 … 255')
    case 'street': return setup(out(13)) + loop('int light = map(analogRead(A0), 0, 1023, 0, 100);', `if (light < ${c.dark}) digitalWrite(13, HIGH);`, 'else digitalWrite(13, LOW);')
    case 'rgb': return setup(out(11), out(10), out(9)) + loop(`analogWrite(11, ${c.cr});  // қызыл`, `analogWrite(10, ${c.cg});  // жасыл`, `analogWrite(9, ${c.cb});   // көк`)
    case 'melody': return `int notes[] = {${notes(c).map((n) => HZ[n - 1]).join(', ')}};\n\n` + setup(out(8)) + loop('for (int i = 0; i < 4; i++) {', '  tone(8, notes[i], 340);', '  delay(400);', '}', 'delay(1000);')
    case 'reaction': return setup(out(13), key, 'Serial.begin(9600);', 'randomSeed(analogRead(A5));') + loop('delay(random(2000, 5000));', hi(13), 'long begin = millis();', 'while (digitalRead(2) == HIGH) {}', 'Serial.println(millis() - begin);', lo(13), 'delay(2000);')
    case 'alarm': return setup('pinMode(2, INPUT);', out(8)) + loop('if (digitalRead(2) == HIGH) {', `  for (int i = 0; i < ${Math.round(c.hold / 0.4)}; i++) {`, '    tone(8, 900);', '    delay(200);', '    tone(8, 1300);', '    delay(200);', '  }', '  noTone(8);', '}')
    case 'counter': return '#include <TM1637Display.h>\nTM1637Display display(3, 4);  // CLK, DIO\nint count = 0;\n\n' + setup(key, 'display.setBrightness(5);', 'display.showNumberDec(0);') + loop('if (digitalRead(2) == LOW) {', `  count = count + ${c.add};`, '  display.showNumberDec(count);', '  while (digitalRead(2) == LOW) {}', '  delay(50);', '}')
    case 'parking': return setup(out(7), 'pinMode(6, INPUT);', out(8)) + loop(...cm, `if (cm > 0 && cm < ${c.stop}) {`, '  tone(8, 1000, 100);', '  delay(180 + cm * 7);', '}')
    case 'thermo': return '#include <DHT.h>\nDHT sensor(2, DHT11);\n\n' + setup(out(10), out(8), 'sensor.begin();') + loop('float temp = sensor.readTemperature();', `bool hot = temp >= ${c.hot};`, 'digitalWrite(10, hot);   // қызыл', 'digitalWrite(8, !hot);   // жасыл', 'delay(1000);')
    case 'crossing': return 'int red = 10, yellow = 9, green = 8;\n\n' + setup(out('red'), out('yellow'), out('green'), out(3), key, 'digitalWrite(green, HIGH);') + loop('if (digitalRead(2) == LOW) {', '  digitalWrite(green, LOW);', '  digitalWrite(yellow, HIGH);', '  delay(1000);', '  digitalWrite(yellow, LOW);', '  digitalWrite(red, HIGH);', `  for (int i = 0; i < ${c.walk * 2}; i++) {`, '    tone(3, 1200, 120);', '    delay(500);', '  }', '  digitalWrite(red, LOW);', '  digitalWrite(green, HIGH);', '}')
  }
}
