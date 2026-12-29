// One talk from "it's broken" to "oh". The page asks the server (or, in the preview, your own Claude); if nobody answers, Morris
// uses the ten questions he knows by heart. Secrets are hidden here, before anything is sent anywhere.
import { PREVIEW, WORKER } from '../config.js'; import { Hider, grave } from '../../shared/mask.js'; import { needsCare } from '../../shared/care.js'; import * as D from '../../shared/duck.js';
const KEY = 'quackback.talk';
async function server(path, body, signal) { if (!WORKER) throw Object.assign(new Error('none'), { code: 'none' }); const r = await fetch(WORKER + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal }), j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error('server'), { code: j.error || 'down' }); return j; }
const limited = (f, ms) => { const c = new AbortController(); let t; return Promise.race([f(c.signal), new Promise((_, no) => { t = setTimeout(() => { c.abort(); no(Object.assign(new Error('slow'), { code: 'slow' })); }, ms); })]).finally(() => clearTimeout(t)); };
export class Talk {
  constructor() { this.hider = new Hider(); this.talk = []; this.code = ''; this.level = 0; this.tell = 0; this.off = 0; this.busyMs = 0; this.last = Date.now(); this.done = false; }
  /** Only the hidden version is ever kept, so a refresh brings back no secret either. */
  save() { try { sessionStorage.setItem(KEY, JSON.stringify({ talk: this.talk, code: this.code, level: this.level, tell: this.tell, off: this.off, busyMs: this.busyMs, done: this.done })); } catch { /* private window */ } }
  static load() { const t = new Talk(); try { const s = JSON.parse(sessionStorage.getItem(KEY)); if (s?.talk?.length) Object.assign(t, s); } catch { /* nothing there */ } return t; }
  static clear() { try { sessionStorage.removeItem(KEY); } catch { /* fine */ } }
  /** Counts time only while something happens; a lunch break isn't debugging. */
  beat() { const n = Date.now(); this.busyMs += Math.min(n - this.last, 5 * 60e3); this.last = n; }
  get minutes() { return Math.max(1, Math.round(this.busyMs / 60e3)); }
  get types() { return this.talk.filter((t) => t.type).map((t) => t.type); }
  get canHint() { return this.types.length >= D.BEFORE_HINT || this.tell >= 3 || this.level > 0; }
  mask(text) { return this.hider.mask(text); }
  /** Adds what the person said. Returns null, or 'grave' / 'care' when Morris has to stop. */
  hear(text) { this.beat(); if (grave(text).length) return 'grave'; const t = this.mask(text).slice(0, D.MAX.say); if (needsCare(t)) return 'care'; if (D.wantsAnswer(t)) this.tell++; this.talk.push({ who: 'me', text: t }); this.save(); return null; }
  paste(raw) { this.code = this.mask(raw).slice(0, D.MAX.code); this.save(); }
  body(level) { return { talk: this.talk.slice(-D.MAX.turns).filter((t, i, a) => i || t.who === 'me' || a.length === 1).map(({ who, text, type }) => ({ who, text, ...(type && { type }) })), code: this.code, level }; }
  classic() { return D.classic(this.types, this.code, this.talk.filter((t) => t.who === 'duck').map((t) => t.text)); }
  async ask(level) {
    const b = this.body(level); while (b.talk[0]?.who === 'duck') b.talk.shift();
    if (!PREVIEW) return limited((s) => server('/duck/ask', b, s), 22e3);
    const { think } = await import('./preview.js'); let again = '';
    for (let i = 0; i < 2; i++) { const r = D.check(await limited((s) => think(D.rules(level), D.talked(b, level, again), D.shape(level, this.types), s), i ? 20e3 : 90e3), b, level); if (!r.again) return r.about === 'danger' ? { care: true } : r; again = r.again; }
    return level ? { hint: '' } : this.classic();
  }
  /** The next thing Morris says: { text, type, tag } or { care } or { offer }. */
  async next() {
    const said = this.talk.filter((t) => t.who === 'me').at(-1)?.text ?? '';
    if (this.tell >= 3 && D.wantsAnswer(said)) return this.say({ text: 'fair. you’ve asked three times. want a hint instead?', offer: true });
    if (D.hello(said)) return this.say({ text: this.types.length ? 'still here. go on.' : 'hello. so, what’s going on?' });
    const front = D.wantsAnswer(said) ? (this.tell === 1 ? 'not yet. ' : 'nearly. ') : ''; let r, why;
    if (D.notCode(said) && this.talk.length < 4) r = { about: 'other', question: 'what’s on your mind?' };
    else try { r = await this.ask(0); } catch (e) { why = e.code || 'down'; r = this.classic(); }
    if (r.care) return { care: true };
    if (r.about === 'other') { this.off++; return this.say({ text: this.off > 2 ? 'noted. i’ll float here until there’s a bug.' : `i’m a duck for bugs. but go on. ${r.question}` }); }
    this.off = 0; return this.say({ text: front + r.question, type: r.type, ...(r.classic && { classic: true }) }, why);
  }
  async hint(level) {
    this.beat(); let r, why; try { r = await this.ask(level); } catch (e) { why = e.code || 'down'; }
    if (r?.care) return { care: true }; this.level = Math.max(this.level, level);
    const text = r?.hint || (level === 1 ? 'start one step before the place that breaks. print the value there, read it out loud, and compare it with what you told me you expect.' : 'i can’t think clearly enough for a cause right now. try this instead: explain the code to me line by line, out loud. stop at the first line where you say “and then it just…”.');
    return this.say({ text, level, ...(!r?.hint && { classic: true }) }, why);
  }
  say(t, why) { const x = { who: 'duck', ...t }; this.talk.push(x); this.save(); return { ...x, why }; }
  /** Turns the talk and their own words into three lines. */
  async sum(answer) {
    this.beat(); if (grave(answer).length) return { grave: true }; const a = this.mask(answer).slice(0, D.MAX.say); if (needsCare(a)) return { care: true };
    this.talk.push({ who: 'duck', text: 'so what was it?' }, { who: 'me', text: a }); this.save(); const first = this.talk.find((t) => t.who === 'me').text, b = { ...this.body(0) }; while (b.talk[0]?.who === 'duck') b.talk.shift(); let r;
    try { r = PREVIEW ? D.checkSum(await limited(async (s) => (await import('./preview.js')).think(D.sumRules, `${D.talked(b, 1).replace(/\nWrite the nudge now\.$/, '')}\nWrite the diary entry now.`, D.sumShape, s), 40e3)) : await limited((s) => server('/duck/sum', b, s), 22e3); } catch { r = null; }
    return r && !r.empty && !r.care && r.problem !== undefined ? { ...r, cause: r.cause || D.line(a), byAi: true } : D.draft(first, a);
  }
}
