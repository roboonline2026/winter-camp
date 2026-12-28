// @ts-expect-error node түрлері жобаға қосылмаған
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
// @ts-expect-error құрастыру скрипті, түрі жазылмаған
import { allKeys, scan } from '../scripts/i18n.mjs'
import ru from '../src/i18n/ru.json'
import ruSay from '../src/i18n/ru-narration.json'
import { narration } from '../src/engine/narration'
import { split } from '../src/engine/narration/split'

/** Ескі бағдарламаның беттері: оларға ешқандай сілтеме апармайды, сондықтан аударылмаған */
const old = /day1.(games|graphics|tools)|day2.(anim|bgs)|day3.(chance|rules|vars)|day4.design|content.(missions|quiz|quizDays)\.ts|pages.(Maker|World|Costume|Quiz)\.tsx/
const words = ru as Record<string, string>, say = ruSay as Record<string, string>
const files = (allKeys() as { file: string; keys: string[] }[]).filter((f) => !old.test(f.file))
const holes = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join()

test('Әр қазақша жолдың орысшасы бар', () => { expect(files.flatMap((f) => f.keys.filter((k) => !(k in words)).map((k) => `${f.file}: ${k}`))).toEqual([]) })
test('Орысшада барлық орын сақталған және қазақ әрпі қалмаған', () => {
  expect(Object.entries(words).filter(([k, v]) => holes(k) !== holes(v)).map(([k]) => k)).toEqual([])
  expect(Object.values({ ...words, ...say }).filter((v) => /[әғқңөұүһіӘҒҚҢӨҰҮҺІ]/.test(v))).toEqual([])
})
test('Диктордың орысша мәтіні сөйлем санымен сәйкес: анимация соған байланған', () => {
  for (const [id, text] of Object.entries(say)) expect([id, split(text).length]).toEqual([id, split(narration[id]).length])
  const used = files.filter((f) => /content.day\d/.test(f.file)).flatMap((f) => [...readFileSync(f.file, 'utf8').matchAll(/narration: '([^']+)'/g)].map((m) => m[1]))
  // Кейіпкер салу қадамдары мен деңгейлердің мәтіні нөмірмен алынады
  used.push(...Object.keys(narration).filter((id) => /^[sl]-\d+$/.test(id)))
  expect(used.filter((id) => !say[id])).toEqual([])
})
test('Әдепкі мәндегі мәтін де табылады', () => { expect(scan('const f = ({ a = `Сәлем`, b }) => a', 'a.ts').keys).toEqual(['Сәлем']) })
test('Аударғыш кодты бұзбайды', () => {
  const r = scan('const a = { \'кілт\': `${n}-күн` }; const b = <p title="Сәлем">Иә, {x} де</p>', 'a.tsx')
  expect(r.keys).toEqual(['{0}-күн', 'Сәлем', 'Иә,', 'де'])
  expect(r.code()).toBe('const a = { \'кілт\': __t("{0}-күн", n) }; const b = <p title={__t("Сәлем")}>{__t("Иә,") + " "}{x}{" " + __t("де")}</p>')
})
