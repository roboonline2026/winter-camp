import type { CampDay } from '../camp'
import { day1 } from './day1'
import { day2 } from './day2'
import { day3 } from './day3'
import { day4 } from './day4'
import { day5 } from './day5'
import type { Scene } from './kit'

export type { Check, Facts, Node, Scene } from './kit'
const scripts: Record<number, Scene[]> = { 1: day1, 2: day2, 3: day3, 4: day4, 5: day5 }
export const scriptOf = (d: CampDay): Scene[] => scripts[d.id]
