import type { DNode } from '@/engine/drawing/nodes'
import type { Block, Dir } from '@/engine/program/types'
import type { GameDoc } from '@/engine/game/types'

export type AgeGroup = '7-9' | '10-11' | '12-13'
export interface Profile { nickname: string; age: AgeGroup; startedAt: string }
export interface Settings {
  sfx: boolean; narration: boolean; volume: number; subtitles: boolean; speed: number
  reducedMotion: boolean; largeUi: boolean; liveUrl: string
}
export interface ActivityProgress { step: number; doneSteps: string[]; done: boolean; mistakes: number; doneAt?: string }
export interface LevelProgress { stars: number; attempts: number; mistakes: number; blocks: number; doneAt: string | null; program: Block[] | null; ageKey: string }
export interface QuizProgress { best: number; last: number; total: number; wrong: string[]; tries: number; doneAt: string }

export interface HeroData {
  nodes: DNode[]
  sprite: { url: string; w: number; h: number; color: string } | null
  name: string; personality: string; power: string; mission: string
  concept: string; mode: 'guided' | 'free'
  step: number
  ready: boolean
  updatedAt: number
  /** Екінші костюм. src – қай спрайтқа жасалғаны: кейіпкер өзгерсе, жұп қайта салынады */
  walk?: { nodes: DNode[]; urls: [string, string]; w: number; h: number; src: string }
}
export interface CustomLevel { cols: number; rows: number; map: string[]; dir: Dir; program: Block[]; solved: boolean }
export type ProjectData =
  | { kind: 'drawing'; nodes: DNode[] }
  | { kind: 'pixel'; pixels: (string | null)[] }
  | { kind: 'level'; level: CustomLevel }
  | { kind: 'background'; nodes: DNode[] }
  | { kind: 'game'; doc: GameDoc }
  /** Зертхана жобасы: .sb3 файлы */
  | { kind: 'scratch'; file: Blob }
export interface Project { id: string; name: string; createdAt: number; updatedAt: number; thumb: string; data: ProjectData }
