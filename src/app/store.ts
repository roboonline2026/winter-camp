import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ActivityProgress, HeroData, LevelProgress, Profile, QuizProgress, Settings } from './types'
import type { Block } from '@/engine/program/types'
import { achievements } from '@/content/achievements'
import { db } from './db'

export interface ProgressState {
  profile: Profile | null
  settings: Settings
  activities: Record<string, ActivityProgress>
  levels: Record<number, LevelProgress>
  quiz: QuizProgress | null
  /** 2-күннен бастап тест нәтижелері */
  quizzes: Record<number, QuizProgress>
  xp: number
  crystals: number
  badges: Record<string, string>
  customSolved: number
  activeSeconds: number
  lastRoute: string | null
  questions: string[]
  /** 5-күн: балаға ұнаған жобалар */
  picks: string[]
  /** Жаңа ғана алынған белгілер – экранда бір рет көрсетіледі */
  newBadges: string[]
}
interface Actions {
  setProfile: (p: Partial<Profile>) => void
  setSettings: (s: Partial<Settings>) => void
  visit: (route: string) => void
  goStep: (activity: string, step: number) => void
  completeStep: (activity: string, stepId: string, next: number, reward: { xp: number; crystals?: number }) => void
  completeActivity: (activity: string, reward?: { xp: number; crystals?: number }) => void
  mistake: (activity: string) => void
  saveProgram: (level: number, program: Block[], ageKey: string) => void
  failLevel: (level: number) => void
  winLevel: (level: number, r: { stars: number; blocks: number; crystals: number }) => { first: boolean; gained: number }
  finishQuiz: (q: { score: number; total: number; wrong: string[] }, day?: number) => void
  solveCustom: () => void
  tick: (s: number) => void
  setQuestions: (q: string[]) => void
  clearNewBadges: () => void
  setPicks: (p: string[]) => void
  reset: () => void
}
const motionOff = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
export const defaultSettings: Settings = { sfx: true, narration: true, volume: 0.8, subtitles: true, speed: 1, reducedMotion: motionOff, largeUi: false, liveUrl: '' }
const initial = (): ProgressState => ({
  profile: null, settings: defaultSettings, activities: {}, levels: {}, quiz: null, quizzes: {}, xp: 0, crystals: 0,
  badges: {}, customSolved: 0, activeSeconds: 0, lastRoute: null, questions: [], picks: [], newBadges: [],
})
const blankActivity: ActivityProgress = { step: 0, doneSteps: [], done: false, mistakes: 0 }
const blankLevel: LevelProgress = { stars: 0, attempts: 0, mistakes: 0, blocks: 0, doneAt: null, program: null, ageKey: '' }
const now = () => new Date().toISOString()

export function withBadges(s: ProgressState): ProgressState {
  const fresh = achievements.filter((a) => !s.badges[a.id] && a.test(s)).map((a) => a.id)
  if (!fresh.length) return s
  return { ...s, badges: { ...s.badges, ...Object.fromEntries(fresh.map((id) => [id, now()])) }, newBadges: [...s.newBadges, ...fresh] }
}

export const useApp = create<ProgressState & Actions>()(persist((set, get) => {
  const act = (id: string) => get().activities[id] ?? blankActivity
  const lvl = (id: number) => get().levels[id] ?? blankLevel
  const upd = (f: (s: ProgressState) => ProgressState) => set((s) => withBadges(f(s)))
  return {
    ...initial(),
    setProfile: (p) => set((s) => ({ profile: { nickname: 'Зерттеуші', age: '10-11', startedAt: now(), ...s.profile, ...p } })),
    setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
    visit: (lastRoute) => set({ lastRoute }),
    goStep: (id, step) => set((s) => ({ activities: { ...s.activities, [id]: { ...act(id), step } } })),
    completeStep: (id, stepId, next, r) => {
      const a = act(id), first = !a.doneSteps.includes(stepId)
      upd((s) => ({ ...s, activities: { ...s.activities, [id]: { ...a, step: next, doneSteps: first ? [...a.doneSteps, stepId] : a.doneSteps } },
        xp: s.xp + (first ? r.xp : 0), crystals: s.crystals + (first ? r.crystals ?? 0 : 0) }))
    },
    completeActivity: (id, r) => {
      const a = act(id), first = !a.done
      upd((s) => ({ ...s, activities: { ...s.activities, [id]: { ...a, done: true, doneAt: a.doneAt ?? now() } },
        xp: s.xp + (first ? r?.xp ?? 0 : 0), crystals: s.crystals + (first ? r?.crystals ?? 0 : 0) }))
    },
    mistake: (id) => set((s) => ({ activities: { ...s.activities, [id]: { ...act(id), mistakes: act(id).mistakes + 1 } } })),
    saveProgram: (id, program, ageKey) => set((s) => ({ levels: { ...s.levels, [id]: { ...lvl(id), program, ageKey } } })),
    failLevel: (id) => set((s) => ({ levels: { ...s.levels, [id]: { ...lvl(id), attempts: lvl(id).attempts + 1, mistakes: lvl(id).mistakes + 1 } } })),
    winLevel: (id, r) => {
      const l = lvl(id), first = !l.doneAt
      const gained = first ? r.crystals + 1 : 0
      upd((s) => ({ ...s, xp: s.xp + (first ? 20 : 0) + Math.max(0, r.stars - l.stars) * 5, crystals: s.crystals + gained,
        levels: { ...s.levels, [id]: { ...l, attempts: l.attempts + 1, stars: Math.max(l.stars, r.stars), blocks: l.doneAt ? Math.min(l.blocks, r.blocks) : r.blocks, doneAt: l.doneAt ?? now() } } }))
      return { first, gained }
    },
    finishQuiz: ({ score, total, wrong }, day = 1) => upd((s) => {
      const old = day === 1 ? s.quiz : s.quizzes[day], q = { best: Math.max(old?.best ?? 0, score), last: score, total, wrong, tries: (old?.tries ?? 0) + 1, doneAt: now() }
      return { ...s, xp: s.xp + Math.max(0, score - (old?.best ?? 0)) * 8, ...(day === 1 ? { quiz: q } : { quizzes: { ...s.quizzes, [day]: q } }) }
    }),
    solveCustom: () => upd((s) => ({ ...s, customSolved: s.customSolved + 1 })),
    tick: (n) => set((s) => ({ activeSeconds: s.activeSeconds + n })),
    setQuestions: (questions) => set({ questions }),
    setPicks: (picks) => set({ picks }),
    clearNewBadges: () => set({ newBadges: [] }),
    reset: () => set(initial()),
  }
}, {
  name: 'genius-lab-camp-v1', version: 1, storage: createJSONStorage(() => localStorage),
  partialize: ({ profile, settings, activities, levels, quiz, quizzes, xp, crystals, badges, customSolved, activeSeconds, lastRoute, questions, picks }) =>
    ({ profile, settings, activities, levels, quiz, quizzes, xp, crystals, badges, customSolved, activeSeconds, lastRoute, questions, picks }),
}))

export const emptyHero: HeroData = { nodes: [], sprite: null, name: '', personality: '', power: '', mission: '', concept: '', mode: 'guided', step: 0, ready: false, updatedAt: 0 }
interface HeroStore { hero: HeroData; loaded: boolean; error: boolean; load: () => Promise<void>; save: (p: Partial<HeroData>) => Promise<void>; clear: () => void }
export const useHero = create<HeroStore>()((set, get) => ({
  hero: emptyHero, loaded: false, error: false,
  load: async () => {
    try { set({ hero: { ...emptyHero, ...(await db.getHero()) }, loaded: true }) } catch { set({ loaded: true, error: true }) }
  },
  save: async (p) => {
    const hero = { ...get().hero, ...p, updatedAt: Date.now() }
    set({ hero })
    try { await db.putHero(hero); set({ error: false }) } catch { set({ error: true }) }
  },
  clear: () => set({ hero: emptyHero }),
}))
