/** Лагерьдің ортақ дерекқоры. Бұл екеуі құпия емес: рұқсатты дерекқордың өз ережелері шектейді */
export const CLOUD_URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://wpxnyzmshtdmvhjrwkvx.supabase.co'
export const CLOUD_KEY = import.meta.env.VITE_SUPABASE_KEY ?? 'sb_publishable_v80FTcFgHr4WHekSa0xswA_0xR43pWZ'

export interface RemoteFile { id: string; name: string; saved_at: number }
export interface Snapshot {
  id: string; name: string
  days: { id: number; is_open: boolean; home_open: boolean }[]
  marks: { day: number; steps: number[]; must: number[]; sent_at: string | null; rev?: number; round?: number; redo?: number[] }[]
  projects: RemoteFile[]
}
const ask = (path: string, o: RequestInit = {}) => fetch(`${CLOUD_URL}${path}`, { ...o, headers: { apikey: CLOUD_KEY, ...o.headers }, signal: AbortSignal.timeout(30000) })
const rpc = async <T,>(name: string, body: unknown): Promise<T> => {
  const r = await ask(`/rest/v1/rpc/${name}`, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })
  if (!r.ok) throw new Error(`${name}: ${r.status}`)
  return r.json() as Promise<T>
}
const file = (code: string, id: string, o: RequestInit = {}, extra = '') => ask(`/functions/v1/camp-files?id=${id}${extra}`, { ...o, headers: { 'x-camp-code': code } })

export interface ZoomPass { signature: string; number: string; pass: string; name: string }
/** Мұғалім енгізген Zoom сілтемесі мен кіру кодын бір жолға жинайды: сілтеме#код. Zoom сілтемесі болмаса – null */
export const zoomLink = (text: string, pass: string) => {
  const m = /https:\/\/(?:[\w-]+\.)?zoom\.us\/j\/\d{9,12}(?!\d)(?:\?[^\s#]*)?/.exec(text)
  return m && pass.trim() ? `${m[0]}#${encodeURIComponent(pass.trim())}` : null
}
/** Кодтың орнына бүкіл сілтеме қойылса да (…/my#код), тек кодты алады */
export const cleanCode = (s: string) => s.slice(s.lastIndexOf('#') + 1).replace(/\D/g, '').slice(0, 10)
export const showCode = (c: string) => c.replace(/^(\d{3})(\d{3})(\d+)$/, '$1 $2 $3')
export const cloud = {
  /** Код қате болса – null */
  enter: (code: string) => rpc<Snapshot | null>('camp_enter', { p_code: code }),
  mark: (code: string, day: number, steps: number[], must: number[], sent: boolean, rev: number) => rpc<boolean>('camp_mark', { p_code: code, p_day: day, p_steps: steps, p_must: must, p_sent: sent, p_rev: rev }),
  /** Жауап нөмірі: 204 – сақталды, 409 – серверде жаңарағы бар, 413 – тым үлкен, 507 – жоба саны шектен асты */
  put: async (code: string, f: { id: string; name: string; saved: number; data: Blob }) => (await file(code, f.id, { method: 'POST', body: f.data }, `&saved=${f.saved}&name=${encodeURIComponent(f.name)}`)).status,
  get: async (code: string, id: string) => { const r = await file(code, id); if (!r.ok) throw new Error(`file: ${r.status}`); return r.blob() },
  /** Zoom рұқсаты. Күйі: 404 – мұғалім сілтеме қоймаған, 409 – күн жабық, 503 – Zoom кілттері қойылмаған */
  zoom: async (code: string, day: number) => {
    const r = await ask(`/functions/v1/camp-zoom?day=${day}`, { method: 'POST', headers: { 'x-camp-code': code } })
    return { status: r.status, pass: r.ok ? ((await r.json()) as ZoomPass) : undefined }
  },
  drop: async (code: string, id: string) => (await file(code, id, { method: 'DELETE' })).ok,
}
