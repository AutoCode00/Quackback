// What this browser knows about your diary. Private texts live only here and in the file you export.
import { PREVIEW } from '../config.js'; import { get, set } from './store.js'; import { chain as real, ethers, Told, SAY } from './chain.js'; import * as pv from './preview.js'; import { BUGS } from '../../shared/duck.js';
export const chain = PREVIEW ? pv.chain : real;
export const me = { address: null }; const subs = new Set(); export const onMe = (f) => (subs.add(f), () => subs.delete(f)); const tell = () => subs.forEach((f) => f(me));
export async function refreshMe(a) { me.address = a ?? (chain.hasWallet() ? await chain.current() : null); tell(); return me.address; }
export async function enter() { const a = await chain.connect(); if (!(await chain.onRightChain())) await chain.switchChain(); return refreshMe(a); }
export const join = (e) => [e.problem, e.cause, e.lesson].map((s) => s.replace(/\s+/g, ' ').trim()).join('\n');
export const split = (t) => { const [problem = '', cause = '', ...rest] = String(t || '').split('\n'); return { problem, cause, lesson: rest.join(' ') }; };
export const digest = async (text) => { const { keccak256, toUtf8Bytes } = await ethers(); return keccak256(toUtf8Bytes(text)); };
/** A private text gets a random salt first, so nobody can guess short lessons from the hash on the chain. */
export async function seal({ kind, minutes, open, ...lines }) { const text = join(lines), salt = open ? '' : (await ethers()).hexlify((await ethers()).randomBytes(32)); return { kind, minutes, open, text, salt, hash: await digest(open ? text : `${salt}\n${text}`), at: Math.floor(Date.now() / 1000) }; }
export const papers = () => get('papers', {});
/** An entry that was changed or given up before it was sent leaves nothing behind. */
export const forget = (hash) => { const w = waiting().find((x) => x.hash === hash); if (!w || w.state === 'sent') return; drop(hash); const p = { ...papers() }; delete p[hash]; set('papers', p); };
const remember = (e) => { if (!e.open) set('papers', { ...papers(), [e.hash]: { text: e.text, salt: e.salt } }); };
/** Entries that aren't on the chain yet. They wait here until they are. */
export const waiting = () => get('waiting', []);
const put = (e) => set('waiting', [...waiting().filter((w) => w.hash !== e.hash), e]); export const drop = (hash) => set('waiting', waiting().filter((w) => w.hash !== hash));
export async function keep(e, onSent) { put({ ...e, state: 'waiting' }); remember(e); try { await chain.keep(me.address, e, (tx) => { put({ ...e, state: 'sent', tx }); onSent?.(tx); }); drop(e.hash); } catch (err) { const w = waiting().find((x) => x.hash === e.hash); put({ ...(w ?? e), state: err.code === 'slow' ? 'sent' : 'waiting' }); throw err; } }
/** Looks up what became of entries that were sent before the page was closed. */
export async function settle() { for (const w of waiting()) if (w.state === 'sent' && w.tx) try { const f = await chain.fate(w.tx); if (f === 'done') drop(w.hash); if (f === 'failed') put({ ...w, state: 'waiting', tx: null }); } catch { /* next time */ } return waiting(); }
/** Puts the private texts back beside their hashes. */
export const read = (list) => { const p = papers(); return list.map((e) => ({ ...e, ...split(e.open ? e.text : p[e.hash]?.text), here: e.open || Boolean(p[e.hash]) })); };
export const exportText = () => JSON.stringify({ app: 'quackback', note: 'Private lessons. The hash of each one is on BOT Chain: keccak256(salt + newline + text).', papers: papers() }, null, 2);
export async function importText(raw) { let j; try { j = JSON.parse(raw); } catch { throw new Told('file', 'this isn’t a quackback file.'); } if (j?.app !== 'quackback' || typeof j.papers !== 'object' || !j.papers) throw new Told('file', 'this isn’t a quackback file.'); let n = 0; const next = { ...papers() }; for (const [h, p] of Object.entries(j.papers).slice(0, 5000)) if (typeof p?.text === 'string' && /^0x[0-9a-f]{64}$/i.test(p.salt) && p.text.length < 3000 && (await digest(`${p.salt}\n${p.text}`)) === h) { next[h] = { text: p.text, salt: p.salt }; n++; } set('papers', next); return n; }
const DAYS = ['sundays', 'mondays', 'tuesdays', 'wednesdays', 'thursdays', 'fridays', 'saturdays'], HABIT = ['not waiting for something to finish', 'values that aren’t there', 'one type dressed as another', 'names and typos', 'steps in the wrong order', 'yesterday’s data', 'setup and versions', 'other people’s code'];
export const spent = (m) => (m < 1 ? 'under a minute' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
/** Plain counting. It says nothing until there are three entries, and never guesses. */
export function patterns(list) {
  if (list.length < 3) return []; const out = [], count = (f) => { const c = {}; for (const e of list) { const k = f(e); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]); }, day = (e) => new Date(e.at * 1000).getDay();
  const [[kind, n], next] = count((e) => e.kind); if (n >= 2 && n > (next?.[1] ?? 0)) { const own = list.filter((e) => e.kind === Number(kind)), d = {}; own.forEach((e) => (d[day(e)] = (d[day(e)] || 0) + 1)); const [[wd, k]] = Object.entries(d).sort((a, b) => b[1] - a[1]); out.push(`${n} of your ${list.length} bugs were about ${HABIT[kind]}${k >= 2 && k > own.length / 2 ? `, mostly on ${DAYS[wd]}` : ''}.`); }
  const [[wd, w], after] = count(day); if (w >= 3 && w > (after?.[1] ?? 0)) out.push(`${DAYS[wd]} are your buggiest day: ${w} of ${list.length}.`);
  const slow = BUGS.map((b, i) => { const l = list.filter((e) => e.kind === i); return [i, l.length, l.reduce((s, e) => s + e.minutes, 0) / (l.length || 1)]; }).filter((x) => x[1] >= 2).sort((a, b) => b[2] - a[2]); if (slow.length > 1 && slow[0][2] > slow[1][2] * 1.3) out.push(`${BUGS[slow[0][0]]} bugs take you longest, ${spent(Math.round(slow[0][2]))} on average.`);
  return out;
}
export { SAY };
