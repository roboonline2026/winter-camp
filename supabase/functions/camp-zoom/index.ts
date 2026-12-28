// Zoom кездесуіне кіру рұқсаты. Бала жеке кодымен сұрайды, мұғалім эфирді Zoom бағдарламасынан жүргізеді. Zoom құпиясы тек серверде тұрады.
// Кездесу баланың өз тобынан алынады: ешкім басқа кездесуге рұқсат ала алмайды.
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'x-camp-code, content-type, apikey, authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const say = (status: number, body?: unknown) => new Response(body ? JSON.stringify(body) : null, { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })
const b64 = (x: Uint8Array) => btoa(String.fromCharCode(...x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const text = (s: string) => new TextEncoder().encode(s)

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return say(204)
  if (req.method !== 'POST') return say(405)
  const code = req.headers.get('x-camp-code') ?? '', day = Number(new URL(req.url).searchParams.get('day'))
  if (!/^[0-9]{10}$/.test(code)) return say(400)
  const { data: s, error: bad } = await db.from('students').select('name, group_id, groups(live_url)').eq('code', code).maybeSingle()
  if (bad) return say(500)
  if (!s) return say(401)
  const { data: d } = await db.from('group_days').select('is_open').eq('group_id', s.group_id).eq('day', day).maybeSingle()
  if (!d?.is_open) return say(409)
  const key = Deno.env.get('ZOOM_CLIENT_ID')?.trim(), secret = Deno.env.get('ZOOM_CLIENT_SECRET')?.trim()
  if (!key || !secret) return say(503)
  const url = (s.groups as unknown as { live_url: string }).live_url
  // Сілтеме түрі: https://us05web.zoom.us/j/12345678901?pwd=…#кіру коды
  const link = /^https:\/\/(?:[\w-]+\.)?zoom\.us\/j\/(\d{9,12})/.exec(url)
  if (!link) return say(404)
  const at = new URL(url), iat = Math.floor(Date.now() / 1000) - 30, exp = iat + 2 * 3600
  const body = `${b64(text(JSON.stringify({ alg: 'HS256', typ: 'JWT' })))}.${b64(text(JSON.stringify({ appKey: key, mn: link[1], role: 0, iat, exp, tokenExp: exp })))}`
  const k = await crypto.subtle.importKey('raw', text(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const signature = `${body}.${b64(new Uint8Array(await crypto.subtle.sign('HMAC', k, text(body))))}`
  return say(200, { signature, number: link[1], pass: decodeURIComponent(at.hash.slice(1)) || at.searchParams.get('pwd') || '', name: s.name })
})
