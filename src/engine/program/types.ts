/** 0 – солтүстік, 1 – шығыс, 2 – оңтүстік, 3 – батыс */
export type Dir = 0 | 1 | 2 | 3
export type SimpleType = 'forward' | 'left' | 'right'
export type BlockType = SimpleType | 'repeat'

export interface SimpleBlock { id: string; type: SimpleType }
export interface RepeatBlock { id: string; type: 'repeat'; times: number; body: Block[] }
export type Block = SimpleBlock | RepeatBlock

/**
 * Карта таңбалары: S бастау, F мәре, X бастау әрі мәре, * кристалл,
 * . жол, T шырша, O тас, W мұз суы.
 */
export interface MapSpec { map: string[]; dir: Dir }

export interface World {
  w: number
  h: number
  cells: string[][]
  start: { x: number; y: number; dir: Dir }
  finish: { x: number; y: number } | null
  crystals: { x: number; y: number }[]
}

export interface Hero { x: number; y: number; dir: Dir; mask: number }

export type FrameEvent = 'move' | 'turn' | 'crash' | 'crystal' | 'loop'
export interface Frame {
  hero: Hero
  event: FrameEvent
  blockId: string
  /** Белсенді циклдар: id → нешінші қайталау */
  loops: { id: string; round: number; times: number }[]
  crash?: { x: number; y: number; what: string }
}
export type Outcome = 'win' | 'crash' | 'incomplete' | 'limit' | 'empty'
export interface RunResult { frames: Frame[]; outcome: Outcome; final: Hero; collected: number }
