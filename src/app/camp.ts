import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Мұғалім басқаратын бөлік. Дерекқор қосылғанда осы екі тізім серверден келеді */
interface Access { open: number[]; ended: number[] }
/** Оқушының белгілері */
interface Marks { steps: Record<number, number[]>; must: Record<number, number[]>; sent: Record<number, string> }
interface Camp extends Access, Marks {
  setOpen: (day: number, on: boolean) => void
  setEnded: (day: number, on: boolean) => void
  toggle: (kind: 'steps' | 'must', day: number, i: number) => void
  send: (day: number, on: boolean) => void
  resetMarks: () => void
}
const flip = (l: number[], x: number, on = !l.includes(x)) => (on ? [...new Set([...l, x])] : l.filter((v) => v !== x)).sort((a, b) => a - b)
export const useCamp = create<Camp>()(persist((set) => ({
  open: [1], ended: [], steps: {}, must: {}, sent: {},
  setOpen: (day, on) => set((s) => ({ open: flip(s.open, day, on) })),
  setEnded: (day, on) => set((s) => ({ ended: flip(s.ended, day, on) })),
  toggle: (kind, day, i) => set((s) => ({ [kind]: { ...s[kind], [day]: flip(s[kind][day] ?? [], i) } }) as Partial<Camp>),
  send: (day, on) => set((s) => { const sent = { ...s.sent }; if (on) sent[day] = new Date().toISOString(); else delete sent[day]; return { sent } }),
  resetMarks: () => set({ steps: {}, must: {}, sent: {} }),
}), { name: 'genius-lab-camp-days-v1', version: 1, storage: createJSONStorage(() => localStorage) }))

/** Бүгінгі күн – ашылған күндердің соңғысы */
export const today = (open: number[]) => (open.length ? Math.max(...open) : 0)
/** Эфир бөлмесінің ішіндегі зертхана терезесі ме */
export const embedded = typeof window !== 'undefined' && window.self !== window.top
