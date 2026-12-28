import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { cloud, type RemoteFile, type Snapshot } from './cloud'
import { db } from './db'
import { useApp } from './store'

/** Мұғалім басқаратын бөлік: серверден келеді, интернет үзілсе соңғы күйі қалады */
interface Access { open: number[]; ended: number[] }
/** Оқушының белгілері */
interface Marks { steps: Record<number, number[]>; must: Record<number, number[]>; sent: Record<number, string> }
/** Мұғалімнің өзгерісі: rev – нешінші өзгеріс, round – күн қанша рет басынан басталды, redo – қайта жасалатын қадамдар */
interface Redo { rev: Record<number, number>; round: Record<number, number>; redo: Record<number, number[]> }
interface Camp extends Access, Marks, Redo {
  student: { id: string; name: string; code: string } | null
  /** Осы браузердегі жобалар кімдікі */
  owner: string | null
  /** Серверге әлі жетпеген күндер */
  dirty: number[]
  remote: RemoteFile[]
  /** Жобаның серверге жеткен нұсқасы (updatedAt) */
  pushed: Record<string, number>
  /** Сервер қабылдамаған нұсқа: файл тым үлкен немесе жоба тым көп */
  refused: Record<string, number>
  dropped: string[]
  /** Сабақ сценарийінің қай бетінде тұр және қайсысы орындалды: осы браузерде ғана сақталады */
  scene: Record<number, { at: number; ok: string[] }>
  place: (day: number, p: Partial<{ at: number; ok: string[] }>) => void
  toggle: (kind: 'steps' | 'must', day: number, i: number) => void
  send: (day: number, on: boolean) => void
}
const flip = (l: number[], x: number, on = !l.includes(x)) => (on ? [...new Set([...l, x])] : l.filter((v) => v !== x)).sort((a, b) => a - b)
const blank = () => ({ student: null, owner: null, open: [], ended: [], steps: {}, must: {}, sent: {}, rev: {}, round: {}, redo: {}, scene: {}, dirty: [], remote: [], pushed: {}, refused: {}, dropped: [] })
export const useCamp = create<Camp>()(persist((set) => ({
  ...blank(),
  place: (day, p) => set((s) => ({ scene: { ...s.scene, [day]: { ...(s.scene[day] ?? { at: 0, ok: [] }), ...p } } })),
  toggle: (kind, day, i) => { set((s) => ({ dirty: flip(s.dirty, day, true), [kind]: { ...s[kind], [day]: flip(s[kind][day] ?? [], i) } }) as Partial<Camp>); later() },
  send: (day, on) => { set((s) => { const sent = { ...s.sent }; if (on) sent[day] = new Date().toISOString(); else delete sent[day]; return { sent, dirty: flip(s.dirty, day, true) } }); later() },
}), { name: 'genius-lab-camp-days-v1', version: 2, migrate: (old) => ({ ...(old as Camp), open: [], ended: [] }), storage: createJSONStorage(() => localStorage) }))

/** Бүгінгі күн – ашылған күндердің соңғысы */
export const today = (open: number[]) => (open.length ? Math.max(...open) : 0)
/** Эфир бөлмесінің ішіндегі зертхана терезесі ме */
export const embedded = typeof window !== 'undefined' && window.self !== window.top
/** Зертхана жобаларының id-і ескі шеберхана жобаларымен шатаспауы үшін */
/** Мұғалімнің сабақтағы жобасы: осы браузерде ғана тұрады, балаға жіберілмейді */
export const TEACHER = 's-teacher-'
export const codeId = (name: string) => `s-${name}`

/** Сервердегі күйді жергілікті күймен біріктіреді: әлі жіберілмеген күннің белгілері сақталады */
export function merge(s: Pick<Camp, 'dirty' | 'steps' | 'must' | 'sent'> & Partial<Pick<Camp, 'rev' | 'round' | 'scene'>>, r: Snapshot): Access & Marks & Redo & Pick<Camp, 'dirty' | 'scene' | 'remote'> {
  const by = <T,>(f: (m: Snapshot['marks'][number]) => T) => Object.fromEntries(r.marks.map((m) => [m.day, f(m)])) as Record<number, T>, rev = by((m) => m.rev ?? 0), round = by((m) => m.round ?? 0)
  // Мұғалім өзгерткен күнде осы құрылғының ескі белгілері есепке алынбайды
  const dirty = s.dirty.filter((d) => (rev[d] ?? 0) === (s.rev?.[d] ?? 0))
  const keep = <T,>(m: Record<number, T>) => Object.fromEntries(dirty.filter((d) => m[d] !== undefined).map((d) => [d, m[d]])) as Record<number, T>
  const fresh = r.marks.filter((m) => !dirty.includes(m.day))
  return {
    rev, round, dirty, redo: by((m) => (m.redo ?? []).filter((x) => !(dirty.includes(m.day) && s.steps[m.day]?.includes(x)))),
    // Күн басынан басталса, сабақ та бірінші беттен ашылады
    scene: Object.fromEntries(Object.entries(s.scene ?? {}).filter(([d]) => (round[+d] ?? 0) === (s.round?.[+d] ?? 0))),
    open: r.days.filter((d) => d.is_open).map((d) => d.id), ended: r.days.filter((d) => d.is_open && d.home_open).map((d) => d.id), remote: r.projects,
    steps: { ...Object.fromEntries(fresh.map((m) => [m.day, m.steps])), ...keep(s.steps) }, must: { ...Object.fromEntries(fresh.map((m) => [m.day, m.must])), ...keep(s.must) },
    sent: { ...Object.fromEntries(fresh.filter((m) => m.sent_at).map((m) => [m.day, m.sent_at as string])), ...keep(s.sent) },
  }
}
async function pushFiles(code: string) {
  for (const id of useCamp.getState().dropped) if (await cloud.drop(code, id)) useCamp.setState((s) => ({ dropped: s.dropped.filter((x) => x !== id) }))
  for (const p of await db.list()) {
    const s = useCamp.getState()
    if (s.student?.code !== code) return
    if (p.data.kind !== 'scratch' || p.id.startsWith(TEACHER) || s.pushed[p.id] === p.updatedAt || s.refused[p.id] === p.updatedAt) continue
    const r = await cloud.put(code, { id: p.id, name: p.name, saved: p.updatedAt, data: p.data.file })
    if (r === 204 || r === 409) useCamp.setState((x) => ({ pushed: { ...x.pushed, [p.id]: p.updatedAt } }))
    else if (r === 413 || r === 507) useCamp.setState((x) => ({ refused: { ...x.refused, [p.id]: p.updatedAt } }))
  }
}
async function run() {
  const s = useCamp.getState(), code = s.student?.code
  if (!code) return
  for (const d of s.dirty) {
    const a = useCamp.getState()
    await cloud.mark(code, d, a.steps[d] ?? [], a.must[d] ?? [], !!a.sent[d], a.rev[d] ?? 0)
    const b = useCamp.getState()
    if (a.steps[d] === b.steps[d] && a.must[d] === b.must[d] && a.sent[d] === b.sent[d]) useCamp.setState({ dirty: b.dirty.filter((x) => x !== d) })
  }
  const r = await cloud.enter(code)
  if (useCamp.getState().student?.code !== code) return
  // Мұғалім баланы тізімнен өшірген: жұмысы осы компьютерде қалады
  if (!r) return useCamp.setState({ student: null, open: [], ended: [] })
  const was = useCamp.getState().round
  useCamp.setState((x) => ({ ...merge(x, r), student: { id: r.id, name: r.name, code } }))
  // Arduino күнінің белгілері бөлек сақталады
  if ((useCamp.getState().round[5] ?? 0) !== (was[5] ?? 0)) useApp.setState((a) => { const { circuit: _, ...activities } = a.activities; return { activities } })
  await pushFiles(code)
}
let busy: Promise<boolean> | null = null
/** Күйді серверге жібереді әрі жаңасын алады. Интернет жоқ болса – false */
export const sync = () => (busy ??= run().then(() => true, (e: unknown) => { console.warn('sync', e); return false }).then((ok) => { busy = null; if (ok && useCamp.getState().dirty.length) later(); return ok }))
let timer = 0
function later() { if (embedded || typeof window === 'undefined') return; clearTimeout(timer); timer = window.setTimeout(() => void sync(), 800) }

/** Басқа құрылғыда жаңарған жобаларды осы браузерге көшіреді */
export async function pull(only?: string) {
  const { student, remote, dropped } = useCamp.getState()
  if (!student) return
  for (const f of remote) {
    if ((only && f.id !== only) || dropped.includes(f.id)) continue
    const p = await db.get(f.id)
    if (p && p.updatedAt >= f.saved_at) continue
    const file = await cloud.get(student.code, f.id)
    await db.put({ id: f.id, name: f.name, createdAt: p?.createdAt ?? f.saved_at, updatedAt: f.saved_at, thumb: p?.thumb ?? `${import.meta.env.BASE_URL}brand/mark.png`, data: { kind: 'scratch', file } })
    useCamp.setState((s) => ({ pushed: { ...s.pushed, [f.id]: f.saved_at } }))
  }
}
export const signIn = (code: string, r: Snapshot) => useCamp.setState((s) => ({ ...merge(s, r), owner: r.id, student: { id: r.id, name: r.name, code } }))
export const forget = () => useCamp.setState(blank())
export const dropFile = (id: string) => { useCamp.setState((s) => ({ dropped: [...new Set([...s.dropped, id])], remote: s.remote.filter((f) => f.id !== id) })); later() }
