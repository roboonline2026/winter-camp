import { expect, test } from 'vitest'
import { camp, labUrl, timeline } from '@/content/camp'
import { lessons } from '@/content/days'
import { today } from '@/app/camp'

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
