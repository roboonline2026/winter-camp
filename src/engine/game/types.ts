import type { DNode } from '@/engine/drawing/nodes'

/** Сахна – Scratch-тегідей: x −240…240, y −180…180, ортасы (0, 0). */
export const W = 240, H = 180, TICK = 1 / 30
export type Num = number | [number, number]
export type VarId = 'score' | 'lives' | 'time'
export type Dir4 = 'right' | 'left' | 'up' | 'down'
export type EdgeId = 'any' | 'left' | 'right' | 'top' | 'bottom'
export type Cond =
  | { t: 'touch'; id: string }
  | { t: 'key'; key: string }
  | { t: 'var'; v: VarId; op: '<' | '>' | '='; n: number }
  | { t: 'edge'; e: EdgeId }
export type BlockT =
  | 'goto' | 'x' | 'y' | 'glide' | 'step' | 'dir' | 'bounce' | 'chase'
  | 'say' | 'costume' | 'size' | 'show' | 'hide' | 'sound'
  | 'wait' | 'repeat' | 'forever' | 'if' | 'ifelse'
  | 'set' | 'add' | 'next' | 'win' | 'lose'
export type HatT = 'start' | 'key' | 'touch' | 'click' | 'level'
/** n, m, k – сандар; s – таңдау немесе мәтін; c – шарт; body, alt – ішкі блоктар */
export interface GBlock { id: string; t: BlockT; n?: Num; m?: Num; k?: Num; s?: string; c?: Cond; body?: GBlock[]; alt?: GBlock[] }
export interface Script { id: string; hat: HatT; s?: string; n?: number; body: GBlock[] }
export interface GSprite {
  id: string; name: string
  /** 'hero' – оқушының өз кейіпкері, 'img' – өз суреті, әйтпесе art.ts ішіндегі сурет аты */
  look: string
  img?: { url: string; w: number; h: number }
  x: number; y: number; size: number
  /** Қай деңгейлерде болады. Бос болса – бәрінде. */
  on?: number[]
  scripts: Script[]
}
export interface Background { preset?: string; nodes?: DNode[]; name?: string }
export interface GameDoc { v: 1; title: string; intro: string; menu: boolean; bgs: Background[]; sprites: GSprite[]; winText: string; loseText: string; /** айнымалының осы ойындағы аты */ labels?: Partial<Record<VarId, string>> }
export interface Assets { hero: { urls: [string, string]; w: number; h: number; walk: boolean; name: string } | null }
