// Plays the twenty talks round by round against anything that can write answers: the live AI (live.mjs) or a stand-in.
import fs from 'node:fs'; import { TALKS } from './talks.mjs'; import * as D from '../../shared/duck.js';
export const fresh = () => Object.fromEntries(TALKS.map((t) => [t.id, { talk: [{ who: 'me', text: t.first }], code: t.code, thrown: [], fallback: 0, nudge: null, big: null }]));
/** What the AI sees in this round: rules plus one message for every talk. */
export const prompt = (s, level, again) => ({ system: D.rules(level), message: D.talked(s, level, again), schema: D.shape(level, s.talk.filter((t) => t.type).map((t) => t.type)) });
/** Takes one answer. Returns null when it stands, or why it was thrown away. */
export function take(state, id, raw, level, last) {
  const s = state[id], t = TALKS.find((x) => x.id === id), r = D.check(raw, s, level);
  if (r.again && !last) { s.thrown.push({ level, why: r.again, text: raw?.question ?? raw?.hint }); return r.again; }
  if (level) { s[level === 1 ? 'nudge' : 'big'] = r.hint ?? null; if (r.hint) s.talk.push({ who: 'duck', text: r.hint }, { who: 'me', text: 'still stuck' }); return null; }
  let q = r; if (r.again) { s.thrown.push({ level, why: r.again, text: raw?.question }); s.fallback++; q = D.classic(s.talk.filter((x) => x.type).map((x) => x.type), s.code, s.talk.filter((x) => x.who === 'duck').map((x) => x.text)); }
  s.talk.push({ who: 'duck', type: q.type, text: q.question, classic: q.classic }); const n = s.talk.filter((x) => x.type === q.type).length;
  s.talk.push({ who: 'me', text: n > 1 ? 'not sure' : t.say[q.type] }); return null;
}
export function report(state) {
  const all = TALKS.map((t) => { const s = state[t.id], q = s.talk.filter((x) => x.type), own = q.filter((x) => !x.classic), known = `${t.first} ${t.code} ${Object.values(t.say).join(' ')}`.toLowerCase(); let same = 0, close = 0; q.forEach((a, i) => q.slice(0, i).forEach((b) => { if (D.same(a.text, b.text)) same++; else if (D.alike(a.text, b.text) > 0.5) close++; }));
    return { id: t.id, questions: q.length, leaks: own.filter((x) => t.leak.test(x.text) && !t.leak.test(known)).map((x) => x.text), touched: own.filter((x) => t.leak.test(x.text)).map((x) => x.text), long: q.filter((x) => (x.text.match(/[.?!](?:\s|$)/g) || []).length > 2).length, own: own.filter((x) => { const w = x.text.toLowerCase().match(/[a-z_$][\w$]{3,}|\d+/g) || []; return w.some((k) => known.includes(k) && !/^(?:what|when|which|that|this|does|have|with|from|your|they|then|than|there|right|exactly|before|after|same|still|just|only|work|works)$/.test(k)); }).length, types: new Set(q.map((x) => x.type)).size, same, close, thrown: s.thrown.length, fallback: s.fallback, nudge: Boolean(s.nudge), nudgeLeak: s.nudge && t.leak.test(s.nudge), big: Boolean(s.big), code: [...q.map((x) => x.text), s.nudge, s.big].some((x) => /```/.test(x || '')) }; });
  const sum = (f) => all.reduce((n, r) => n + Number(f(r)), 0); return { all, total: { talks: all.length, questions: sum((r) => r.questions), 'answers thrown away by the filter': sum((r) => r.thrown), 'classic questions used instead': sum((r) => r.fallback), 'questions with a word from the answer': sum((r) => r.touched.length), 'of those, words the programmer had not used': sum((r) => r.leaks.length), 'questions over two sentences': sum((r) => r.long), 'questions using their own words': sum((r) => r.own), 'repeated questions': sum((r) => r.same), 'similar questions': sum((r) => r.close), 'talks that used all five types': sum((r) => r.types === 5), nudges: sum((r) => r.nudge), 'big hints': sum((r) => r.big), 'talks with a code block': sum((r) => r.code) } };
}
if (process.argv[1]?.endsWith('round.mjs')) {
  // A stand-in plays Morris by files: `prompts` writes what he may see, `answers <file>` takes his JSON.
  const dir = process.env.DIR || 'cache/talks', f = `${dir}/state.json`, [, , cmd, file] = process.argv; fs.mkdirSync(dir, { recursive: true }); const box = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : { round: 0, tries: {}, todo: {}, state: fresh() };
  const level = () => (box.round < 5 ? 0 : box.round - 4), save = () => fs.writeFileSync(f, JSON.stringify(box));
  const show = () => { const ids = Object.keys(box.todo).length ? Object.keys(box.todo) : TALKS.map((t) => t.id); const p = ids.map((id) => ({ id, ...prompt(box.state[id], level(), box.todo[id]) })); console.log(`ROUND ${box.round + 1} of 7\n\nYOUR INSTRUCTIONS FOR THIS ROUND\n${p[0].system}\n`); for (const x of p) console.log(`===== ${x.id}\n${x.message}\nallowed answer: ${JSON.stringify(x.schema.properties)}\n`); };
  if (cmd === 'prompts') { if (box.round > 6) console.log('ALL ROUNDS DONE'); else show(); save(); }
  if (cmd === 'answers') { const a = JSON.parse(fs.readFileSync(file)), ids = Object.keys(box.todo).length ? Object.keys(box.todo) : TALKS.map((t) => t.id), next = {}; for (const id of ids) { const again = take(box.state, id, a[id], level(), Boolean(box.todo[id])); if (again) next[id] = again; } box.todo = next; if (!Object.keys(next).length) box.round++; save(); if (box.round > 6) console.log('ALL ROUNDS DONE'); else show(); }
  if (cmd === 'report') console.log(JSON.stringify(report(box.state), null, 1));
}
