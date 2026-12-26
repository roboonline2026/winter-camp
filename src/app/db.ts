import type { HeroData, Project } from './types'

/** Үлкен жобаларға арналған IndexedDB. Кейін осы интерфейсті Supabase-пен ауыстыруға болады. */
export interface ProjectStorage {
  list(): Promise<Project[]>
  get(id: string): Promise<Project | undefined>
  put(p: Project): Promise<void>
  remove(id: string): Promise<void>
  getHero(): Promise<HeroData | undefined>
  putHero(h: HeroData): Promise<void>
  clear(): Promise<void>
}
const wrap = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
let handle: Promise<IDBDatabase> | null = null
const open = () => (handle ??= new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('genius-lab-camp', 1)
  r.onupgradeneeded = () => { r.result.createObjectStore('projects', { keyPath: 'id' }); r.result.createObjectStore('kv') }
  r.onsuccess = () => ok(r.result)
  r.onerror = () => { handle = null; no(r.error) }
}))
const store = async (name: 'projects' | 'kv', mode: IDBTransactionMode = 'readonly') => (await open()).transaction(name, mode).objectStore(name)

export const db: ProjectStorage = {
  list: async () => ((await wrap((await store('projects')).getAll())) as Project[]).sort((a, b) => b.updatedAt - a.updatedAt),
  get: async (id) => wrap((await store('projects')).get(id)),
  put: async (p) => { await wrap((await store('projects', 'readwrite')).put(p)) },
  remove: async (id) => { await wrap((await store('projects', 'readwrite')).delete(id)) },
  getHero: async () => wrap((await store('kv')).get('hero')),
  putHero: async (h) => { await wrap((await store('kv', 'readwrite')).put(h, 'hero')) },
  clear: async () => { await wrap((await store('projects', 'readwrite')).clear()); await wrap((await store('kv', 'readwrite')).clear()) },
}
export const newId = () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
