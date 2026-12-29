// Morris's brain. It gets the masked talk, asks Claude for one question or hint, and checks the answer before anyone sees it.
// Nothing is stored: no talk, no code, no address. It can live alone or inside another Worker: call `duck(request, env)`
// for any path that starts with BASE_PATH.
import { DurableObject } from 'cloudflare:workers';
import Anthropic from '@anthropic-ai/sdk';
import * as D from '../../shared/duck.js';
import { recheck, grave } from '../../shared/mask.js';
import { needsCare } from '../../shared/care.js';

class Oops extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }

/** Counts questions. One object per visitor and hour, and one per day for everybody. It holds a number, never a word. */
export class Meter extends DurableObject {
  async take(max, keepMs) {
    const n = ((await this.ctx.storage.get('n')) ?? 0) + 1; if (n > max) return false;
    await this.ctx.storage.put('n', n); if (n === 1) await this.ctx.storage.setAlarm(Date.now() + keepMs); return true;
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}
/** Visitors are counted under a code made from their address and the hour, which can't be turned back into the address. */
async function visitor(env, req, hour) {
  const te = new TextEncoder(), key = await crypto.subtle.importKey('raw', te.encode(env.ANTHROPIC_API_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, te.encode(`${hour}:${req.headers.get('cf-connecting-ip') || 'local'}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
async function limits(env, req) {
  const hour = Math.floor(Date.now() / 36e5), day = Math.floor(hour / 24), at = (name) => env.METER.get(env.METER.idFromName(name));
  if (!(await at(`v:${await visitor(env, req, hour)}`).take(Number(env.PER_HOUR || 60), 2 * 36e5))) throw new Oops(429, 'slow-down');
  if (!(await at(`day:${day}`).take(Number(env.PER_DAY || 1500), 48 * 36e5))) throw new Oops(429, 'full-today');
}

async function think(env, system, message, schema) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, maxRetries: 1, timeout: 20_000, ...(env.ANTHROPIC_BASE_URL && { baseURL: env.ANTHROPIC_BASE_URL }) });
  const model = env.MODEL || 'claude-opus-5-6', params = { model, max_tokens: 3000, system, messages: [{ role: 'user', content: message }], output_config: { effort: env.EFFORT || 'low', format: { type: 'json_schema', schema } } };
  // If a safety check stops the first model, another one gets the question. Haiku has no such second try.
  const res = model.includes('haiku') ? await client.messages.create(params) : await client.beta.messages.create({ ...params, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
  if (res.stop_reason !== 'end_turn') return null;
  try { return JSON.parse(res.content.filter((b) => b.type === 'text').at(-1).text); } catch { return null; }
}

/** The masked talk comes in, one question or one hint goes out. A bad answer gets one more try, then a question he knows by heart. */
async function ask(env, t) {
  const asked = t.talk.filter((x) => x.type).map((x) => x.type); let again = '';
  for (let i = 0; i < 2; i++) { const r = D.check(await think(env, D.rules(t.level), D.talked(t, t.level, again), D.shape(t.level, asked)), t, t.level); if (!r.again) return r.about === 'danger' ? { care: true } : r; again = r.again; }
  return t.level ? { hint: '', level: t.level } : D.classic(asked, t.code, t.talk.filter((x) => x.who === 'duck').map((x) => x.text));
}

async function handle(req, env, path) {
  const route = `${req.method} ${path}`;
  if (route === 'GET /health') return { ok: true, ready: Boolean(env.ANTHROPIC_API_KEY) };
  if (route !== 'POST /duck/ask' && route !== 'POST /duck/sum') throw new Oops(404, 'not-found');
  const raw = await req.text(); if (raw.length > 90_000) throw new Oops(413, 'too-long');
  let body; try { body = JSON.parse(raw); } catch { body = null; }
  const t = D.tidy(body); if (!t) throw new Oops(400, 'bad-request');
  // The browser has hidden the secrets already. This is the second look, for a browser that didn't.
  if (grave(`${t.talk.map((x) => x.text).join('\n')}\n${t.code}`).length) throw new Oops(422, 'secret');
  for (const x of t.talk) x.text = recheck(x.text); t.code = recheck(t.code);
  if (needsCare(t.talk.filter((x) => x.who === 'me').at(-1).text)) return { care: true };
  if (!env.ANTHROPIC_API_KEY) throw new Oops(503, 'not-set-up');
  await limits(env, req);
  try { return path === '/duck/sum' ? D.checkSum(await think(env, D.sumRules, `${D.talked(t, 1).replace(/\nWrite the nudge now\.$/, '')}\nWrite the diary entry now.`, D.sumShape)) ?? { empty: true } : await ask(env, t); } catch (e) { console.error('duck', e?.status ?? '', e?.name); throw new Oops(502, 'no-answer'); }
}

const origins = (env) => String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
export async function duck(req, env) {
  const origin = req.headers.get('origin'), allowed = origins(env).includes(origin);
  const headers = { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(allowed && { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400' }) };
  if (req.method === 'OPTIONS') return new Response(null, { status: allowed ? 204 : 403, headers });
  if (origin && !allowed) return new Response('{"error":"wrong-site"}', { status: 403, headers });
  try {
    const path = new URL(req.url).pathname.slice((env.BASE_PATH || '').length).replace(/\/$/, '') || '/';
    return new Response(JSON.stringify(await handle(req, env, path)), { headers });
  } catch (e) {
    if (!(e instanceof Oops)) console.error('duck', e?.name);
    return new Response(JSON.stringify({ error: e instanceof Oops ? e.code : 'broken' }), { status: e.status || 500, headers });
  }
}
export default { fetch: duck };
