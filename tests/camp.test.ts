import { expect, test } from 'vitest'
import { camp, labUrl, timeline } from '@/content/camp'
import { lessons } from '@/content/days'
import { merge, today } from '@/app/camp'
import { cleanCode, showCode } from '@/app/cloud'

test.each(camp)('$id-күн: 5 қадам, 3 талап, эфир 40–50 минут', (d) => {
  expect(d.steps).toHaveLength(5); expect(d.home.must).toHaveLength(3)
  const t = timeline(d), end = t[t.length - 1].to
  expect(end).toBeGreaterThanOrEqual(40); expect(end).toBeLessThanOrEqual(50)
  d.home.practice.forEach((p) => expect(p.to === '/lab' || p.to.replace('/learn/', '') in lessons).toBe(true))
})
test('Бүгінгі күн – ашылғандардың соңғысы', () => { expect(today([1, 3, 2])).toBe(3); expect(today([])).toBe(0) })
test('Эфир мен үй жобалары зертханада ашылады, 5-күні 3D зертхана', () => {
  expect(camp.slice(0, 4).map((d) => labUrl(d, 'camp'))).toEqual([1, 2, 3, 4].map((n) => `/code/camp-${n}`))
  expect(labUrl(camp[4], 'home')).toBe('/circuit')
})
test('Сервердегі күй әлі жіберілмеген белгіні баспайды', () => {
  const r = { id: 'a', name: 'А', live_url: 'https://meet.google.com/x', projects: [], days: [{ id: 1, is_open: true, home_open: true }, { id: 2, is_open: false, home_open: true }], marks: [{ day: 1, steps: [0], must: [], sent_at: null }, { day: 2, steps: [1], must: [0], sent_at: '2027-01-01T00:00:00Z' }] }
  const m = merge({ dirty: [1], steps: { 1: [0, 1], 2: [4] }, must: {}, sent: {} }, r)
  expect(m.steps).toEqual({ 1: [0, 1], 2: [1] }); expect(m.open).toEqual([1]); expect(m.ended).toEqual([1]); expect(Object.keys(m.sent)).toEqual(['2'])
})
test('Код кез келген жазылудан оқылады', () => { expect(cleanCode('#181 211-0090 ')).toBe('1812110090'); expect(showCode('1812110090')).toBe('181 211 0090') })
