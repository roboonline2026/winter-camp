// Бала жобаларының файлдары. Рұқсат баланың жеке кодымен тексеріледі, сондықтан JWT талап етілмейді.
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'x-camp-code, content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS' }
const say = (status: number, body: BodyInit | null = null) => new Response(body, { status, headers: cors })
const MAX = 5 * 1024 * 1024, COUNT = 40

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return say(204)
  const code = req.headers.get('x-camp-code') ?? '', q = new URL(req.url).searchParams, id = q.get('id') ?? ''
  if (!/^[0-9]{10}$/.test(code) || !/^s-[A-Za-z0-9-]{1,40}$/.test(id)) return say(400)
  const { data: s, error } = await db.from('students').select('id').eq('code', code).maybeSingle()
  if (error) return say(500)
  if (!s) return say(401)
  const path = `${s.id}/${id}.sb3`
  if (req.method === 'GET') {
    const { data } = await db.storage.from('projects').download(path)
    return data ? new Response(data, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' } }) : say(404)
  }
  if (req.method === 'DELETE') {
    const { error: a } = await db.storage.from('projects').remove([path])
    if (a) return say(500)
    const { error: b } = await db.from('projects').delete().eq('student_id', s.id).eq('id', id)
    return say(b ? 500 : 204)
  }
  if (req.method !== 'POST') return say(405)
  const name = (q.get('name') ?? '').trim().slice(0, 40) || 'Жоба', saved = Math.floor(Number(q.get('saved')))
  if (!Number.isSafeInteger(saved) || saved <= 0) return say(400)
  if (Number(req.headers.get('content-length') ?? 0) > MAX) return say(413)
  const file = new Uint8Array(await req.arrayBuffer())
  if (file.length > MAX) return say(413)
  if (file[0] !== 0x50 || file[1] !== 0x4b) return say(415)
  const { data: list, error: e1 } = await db.from('projects').select('id, saved_at').eq('student_id', s.id)
  if (e1) return say(500)
  const old = list.find((p) => p.id === id)
  // Басқа құрылғыда жаңарақ нұсқа сақталған болса, оны ескісімен баспаймыз
  if (old && old.saved_at > saved) return say(409)
  if (!old && list.length >= COUNT) return say(507)
  const up = await db.storage.from('projects').upload(path, file, { upsert: true, contentType: 'application/octet-stream' })
  if (up.error) return say(500)
  const { error: e2 } = await db.from('projects').upsert({ student_id: s.id, id, name, saved_at: saved, size: file.length })
  return say(e2 ? 500 : 204)
})
