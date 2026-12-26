import type { DNode } from '@/engine/drawing/nodes'
import type { DemoAction } from '@/engine/drawing/demo'
import type { Rule } from '@/engine/drawing/rules'
import type { BlockT, GameDoc, HatT, Script } from '@/engine/game/types'
import type { Play, Snap } from '@/engine/game/runtime'

export type SceneId = 'story' | 'parts' | 'rules' | 'sprite-bg' | 'costumes' | 'pixel-zoom' | 'pixel-world' | 'shapes' | 'warm' | 'contrast' | 'main-color' | 'command' | 'literal' | 'order' | 'loop' | 'debug'
  | 'world' | 'layers' | 'axes' | 'storm' | 'variable' | 'chance' | 'fair' | 'flow' | 'testing' | 'uno'
/** Тірі көрініс: нақты ойын диктор сағатымен жүреді, жанында блоктары көрінеді */
export interface PlayDemo {
  games: GameDoc[]
  /** Блоктары көрсетілетін спрайттар */
  show: string[]
  /** Әр сөйлемге: қай ойын (g), қандай пернелер басулы, қандай жазу */
  segs: { g?: number; keys?: string[]; tag?: string; axes?: boolean; restart?: boolean }[]
}
/** Ойын тапсырмасының тексерісі: бағдарлама экрансыз орындалып, нәтижесі қаралады */
export interface GameCheck extends Play { text: string; hint: string; test: (tr: Snap[], doc: GameDoc) => boolean }

export interface Option { id: string; text: string; pic?: string; color?: string; commands?: string; why: string }
export interface Card { id: string; text: string }
export type SimId = 'teeth' | 'snowman' | 'sandwich' | 'school' | 'traffic' | 'layers' | 'plan'

/** Оқушыдан күтілетін әрекет. Жаңа түр қосу үшін осында сипаттап, activities/index.tsx ішінде тіркейді. */
export type Action =
  | { kind: 'watch' }
  | { kind: 'object-lab'; min: number }
  | { kind: 'choice'; question: string; options: Option[]; correct: string; code?: Script[]; board?: { map: string[]; dir: 0 | 1 | 2 | 3 }; pic?: string }
  | { kind: 'find-sprites' }
  | { kind: 'classify'; bins: { id: string; title: string }[]; items: { id: string; text: string; pic?: string; color?: string; bin: string; why: string }[] }
  | { kind: 'costume'; min: number }
  | { kind: 'match'; pairs: { a: string; b: string }[] }
  | { kind: 'zoom' }
  | { kind: 'pixel'; target?: string[]; colors: Record<string, string>; minPixels?: number; minColors?: number }
  | { kind: 'compose'; picture: string }
  | { kind: 'contrast'; backgrounds: { name: string; color: string }[]; min: number; colors: string[] }
  | { kind: 'order'; sim: SimId; cards: Card[]; rules: { before: string; after: string; why: string }[] }
  | { kind: 'repeat'; scene: 'stairs' | 'garland'; answer: number }
  | { kind: 'bug'; lines: Card[]; bug: string; why: string; fixed: string[]; result: { bad: string; good: string } }
  | { kind: 'draw'; seed: DNode[]; past?: DNode[][]; guide?: DNode[]; ui: string[]; backdrop?: string; stage?: boolean }
  /** Блокпен бағдарламалау. edit – қай спрайттың бағдарламасы жазылады; solution – тест пен көрсетілімге арналған шешім */
  | { kind: 'game'; goal: string; doc: GameDoc; edit: string; palette: BlockT[]; hats: HatT[]; solution: Script[]; checks: GameCheck[]; demo?: boolean; axes?: boolean }
  | { kind: 'point'; mode: 'tap' | 'set'; bg: string; tasks: { x: number; y: number }[] }
  | { kind: 'mix' }

export interface LessonStep {
  id: string
  title: string
  /** Диктор мәтінінің кілті: content/narration/day-N.json */
  narration: string
  /** Дайын жазбаның жолы. Бос болса manifest.json арқылы ізделеді. */
  audioFile?: string
  demonstration?: SceneId | PlayDemo
  animationTimeline?: DemoAction[]
  highlightedElement?: string
  requiredAction: Action
  validationRules?: Rule[]
  hints: string[]
  successMessage: string
  errorMessage: string
  reward: { xp: number; crystals?: number }
  nextStep?: string
  /** Жылдам орындағандарға арналған қосымша қадам */
  optional?: boolean
}
export interface Lesson { id: string; day?: number; title: string; intro: string; steps: LessonStep[]; next: { to: string; label: string } }
