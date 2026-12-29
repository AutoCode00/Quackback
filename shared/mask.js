// Finds secrets before anything leaves the browser, and once more on the server. No filter is perfect, and the page says so.
// Everything hidden becomes a numbered block like [hidden email 1]. The same thing gets the same number, so Morris can
// still see that two addresses are equal without seeing the address.
import list from './bip39.js';
const WORDS = new Set(list.split(/\s+/));
const HASHY = /(?:\b(?:tx|txn|txid|transaction|block|topics?|digest|root|commit|bytes32|keccak(?:256)?|sha-?\d*|slot|salt|checksum|integrity|id|sig|signature|receipt|image|layer)|hash|Hash|HASH|root|Root|topic\d?)\W{0,14}$/, KEYISH = /(?:priv|secret|key|pk\b|signer|deployer|account)[\w-]*["'\]]?\s*(?:[:=(,]|=>|is)?\s*["'`(]*$/i;
const B58 = '[1-9A-HJ-NP-Za-km-z]';
/** What each kind is called on the page. `grave`: whoever has it can take the money. */
export const KINDS = {
  key: { name: 'private key', grave: true }, seed: { name: 'seed phrase', grave: true }, api: { name: 'api key' }, password: { name: 'password' }, email: { name: 'email' },
  address: { name: 'address', soft: true }, hash: { name: 'hash', soft: true }, person: { name: 'user name', soft: true }, maybe: { name: 'long code', soft: true }, yours: { name: 'text', soft: true },
};
const entropy = (s) => { const n = {}; for (const c of s) n[c] = (n[c] || 0) + 1; return -Object.values(n).reduce((a, k) => a + (k / s.length) * Math.log2(k / s.length), 0); };
const FAKE = /^(?:\W|x{3,}|\*+|\.{3})*(?:your|my|the|some|an?|test|example|sample|dummy|changeme|placeholder|insert|todo|undefined|null|none|true|false|string|number|required|optional|bearer|password|secret|token)?(?:[-_ ]?(?:api|secret|private|access|key|token|password|here|goes|value|id))*\W*$/i;
const reference = (v) => /^(?:process|import|env|os|config|cfg|self|this|req|request|res|ctx|user|props|state|data|body|params|args|settings|secrets|await|new|get|fetch|require|bcrypt|crypto|\$|<|\{|%|@)\b|^[$<{%]|\(|\)|^[a-z]+(?:\.[A-Za-z_]\w*)+$|=>/i.test(v);
// kind, pattern, which group is the secret, extra check(value, text before it, match)
const RULES = [
  ['key', /-----BEGIN [A-Z ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY(?: BLOCK)?-----|$)/g, 0],
  ['api', /\b(?:sk-(?:ant|proj|or|svcacct|live|test)-[\w-]{16,}|sk-[A-Za-z0-9]{20,}|[srp]k_(?:live|test)_[A-Za-z0-9]{10,}|whsec_[\w+/=]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{16,}|xox[abeoprs]-[\w-]{10,}|xapp-[\w-]{20,}|npm_[A-Za-z0-9]{30,}|pypi-[\w-]{30,}|hf_[A-Za-z0-9]{20,}|r8_[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}|dop_v1_[0-9a-f]{40,}|shp(?:at|ss|ca|pa)_[0-9a-fA-F]{20,}|sbp_[0-9a-f]{30,}|re_[A-Za-z0-9_]{20,}|lin_api_[A-Za-z0-9]{20,}|pat[A-Za-z0-9]{14}\.[0-9a-f]{40,}|SG\.[\w-]{16,}\.[\w-]{16,}|AIza[\w-]{30,}|ya29\.[\w-]{20,}|EAA(?=[A-Za-z0-9]*[g-zG-Z])[A-Za-z0-9]{40,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sq0(?:atp|csp)-[\w-]{20,}|key-[0-9a-f]{32})/g, 0],
  ['key', /\b[xyzt]prv[1-9A-HJ-NP-Za-km-z]{100,112}\b/g, 0],
  ['key', new RegExp(`\\[(?:\\s*\\d{1,3}\\s*,){63}\\s*\\d{1,3}\\s*,?\\s*\\]`, 'g'), 0],
  ['key', new RegExp(`(?<!${B58})[5KL]${B58}{50,51}(?![0-9A-Za-z])`, 'g'), 0, (v) => entropy(v) > 4],
  ['hash64', /(?<![0-9a-fA-F])(?:0x)?[0-9a-fA-F]{64}(?![0-9a-fA-F])/g, 0],
  ['sol', new RegExp(`(?<![0-9A-Za-z])${B58}{86,88}(?![0-9A-Za-z])`, 'g'), 0, (v) => entropy(v) > 4.5],
  ['api', /\b\d{8,10}:[A-Za-z0-9_-]{35}(?![\w-])/g, 0],
  ['api', /\beyJ[\w-]{8,}\.[\w-]{8,}(?:\.[\w-]*)?/g, 0],
  ['api', /(?:infura\.io\/(?:ws\/)?v3\/|alchemy(?:api)?\.(?:com|io)\/v2\/|ankr\.com\/\w+\/|quiknode\.pro\/|discord(?:app)?\.com\/api\/webhooks\/\d+\/|hooks\.slack\.com\/services\/)([\w/-]{16,})/g, 1],
  ['password', /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s:/@"']*:([^\s@/"']{1,200})@/gi, 1, (v) => !/^[$<{*]|^x+$|^password$/i.test(v)],
  ['api', /[?&](?:api[_-]?key|key|token|access_token|auth|sig|signature|secret|password)=([^&\s"'`<>]{8,})/gi, 1, (v) => !/^[$<{]/.test(v)],
  ['api', /\b(?:Bearer|Basic)\s+([\w.+/=-]{16,})/g, 1, (v) => /\d/.test(v) || entropy(v) > 3.8],
  ['email', /(?<![\w@/.+-])[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.){1,4}[A-Za-z]{2,18}(?![\w-])/g, 0, (v) => !/^git@/i.test(v) && !/\.(?:png|jpe?g|svg|webp|gif|avif|js|mjs|cjs|ts|tsx|jsx|css|json|tgz|zip|vue|py|sol|md|latest|next)$/i.test(v)],
  ['address', /(?<![0-9a-zA-Z])0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/g, 0, (v) => !/^0x(?:0{36,40}\w{0,4}|e{40}|0*dead)$/i.test(v)],
  ['secretish', /([\w.-]{0,40}(?:api[_-]?key|apikey|secret(?:[_-]?key)?|[_-]token|(?<![a-z])token|passw(?:or)?d|passwd|passphrase|pwd|priv(?:ate)?[_-]?key|mnemonic|access[_-]?key|credentials?))["'\]]{0,2}[ \t]{0,3}(?::=|=>|[:=])[ \t]{0,3}(["'`]?)([^\s"'`,;]{6,200})/gi, 3],
  ['person', /(?:\/Users\/|\/home\/|[A-Z]:\\{1,2}Users\\{1,2})([\w.-]{2,40})(?=[/\\])/g, 1, (v) => !/^(?:user|users|runner|node|ubuntu|root|app|admin|public|shared|default|vercel|circleci|jenkins|git|linuxbrew|you|me|name|username)$/i.test(v)],
  ['maybe', /(["'`])([\w+/=-]{32,200})\1/g, 2, (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v) && entropy(v) > 4.3 && !/^sha\d{3}-/.test(v)],
];
const MAX = 40_000;

/** Seed phrases: twelve or more words from the list in a row, or a line that is one word short of being one. */
function seeds(text) {
  const out = [], re = /[A-Za-z]+/g; let run = [], m, end = -1;
  const close = () => { if (run.length >= 12) out.push([run[0][0], run.at(-1)[1]]); run = []; };
  while ((m = re.exec(text))) {
    const w = m[0].toLowerCase(), gap = run.length ? text.slice(end, m.index) : '';
    if (run.length && !/^[\s,;"'`.:()[\]\d|/*#>_-]{1,14}$/.test(gap)) close();
    // A number that belongs to the next word ("1. abandon") is hidden with it.
    if (WORDS.has(w)) run.push([m.index, m.index + w.length]); else close(); end = m.index + w.length;
  }
  close();
  for (const l of text.matchAll(/^.*$/gm)) { const w = [...l[0].replace(/^[^:=]{0,30}[:=]/, (h) => ' '.repeat(h.length)).matchAll(/[A-Za-z]+/g)]; if (![12, 15, 18, 21, 24].includes(w.length) || /[(){}<>;?!]/.test(l[0])) continue; const hit = w.filter((x) => WORDS.has(x[0].toLowerCase())).length; if (hit >= w.length - 2 && w.every((x) => x[0].length > 2 && x[0].length < 10)) out.push([l.index + w[0].index, l.index + w.at(-1).index + w.at(-1)[0].length]); }
  return out;
}
/** Finds everything. Returns [{ kind, start, end, value }] in order, without overlaps. */
export function find(text) {
  text = String(text).slice(0, MAX); const hits = [];
  const add = (kind, start, value) => { const end = start + value.length; if (value && !hits.some((h) => start < h.end && end > h.start)) hits.push({ kind, start, end, value }); };
  for (const [a, b] of seeds(text)) add('seed', a, text.slice(a, b));
  for (const [kind, re, group, check] of RULES) {
    for (const m of text.matchAll(re)) {
      const v = m[group], at = group ? m.index + m[0].lastIndexOf(v) : m.index, before = text.slice(Math.max(0, at - 48), at);
      if (!v || (check && !check(v, before, m))) continue;
      if (kind === 'hash64') { const hex = v.replace(/^0x/i, ''); if (/^0{20}/.test(hex) || /^(.)\1+$/.test(hex)) continue; add(HASHY.test(before) && !KEYISH.test(before) ? 'hash' : 'key', at, v); }
      else if (kind === 'sol') add(HASHY.test(before) && !KEYISH.test(before) ? 'hash' : 'key', at, v);
      else if (kind === 'secretish') {
        const [, name, quote] = m; if (reference(v) || FAKE.test(v) || /^\[hidden/.test(v)) continue;
        const env = /^[A-Z][A-Z0-9_]*$/.test(name); if (!quote && !env && !(v.length >= 12 && (/\d/.test(v) || (v.length >= 20 && entropy(v) > 3.9 && /[a-z][A-Z]/.test(v))) && /[a-z]/i.test(v) && !/[.()[\]]/.test(v))) continue;
        if (quote && /^[a-z]+(?:[-_ ][a-z]+)*$/.test(v) && !/passw|pwd|secret/i.test(name)) continue; // token: "access-token"
        add(/priv|mnemonic/i.test(name) && v.length > 30 ? 'key' : /passw|pwd|passphrase/i.test(name) ? 'password' : 'api', at, v);
      } else add(kind, at, v);
    }
  }
  return hits.sort((a, b) => a.start - b.start);
}
/** One talk has one Hider, so numbers stay the same from the first word to the last. */
export class Hider {
  constructor() { this.seen = new Map(); this.count = {}; this.extra = new Set(); this.open = new Set(); }
  /** The person can hide more, and can show something that was no secret. A key or a seed phrase stays hidden. */
  hide(value) { value = value.trim(); if (value.length > 1) { this.extra.add(value); this.open.delete(value); } }
  show(value) { const k = [...this.seen.values()].find((s) => s.value === value); if (KINDS[k?.kind]?.soft) { this.open.add(value); this.extra.delete(value); } }
  label(kind, value) { let s = this.seen.get(value); if (!s) { const n = (this.count[kind] = (this.count[kind] || 0) + 1); s = { kind, value, label: `[hidden ${KINDS[kind].name} ${n}]` }; this.seen.set(value, s); } return s; }
  /** Splits text into plain parts and hidden parts. */
  parts(text) {
    text = String(text); const hits = find(text).filter((h) => !this.open.has(h.value));
    for (const x of this.extra) for (let i = text.indexOf(x); i >= 0; i = text.indexOf(x, i + x.length)) if (!hits.some((h) => i < h.end && i + x.length > h.start)) hits.push({ kind: 'yours', start: i, end: i + x.length, value: x });
    hits.sort((a, b) => a.start - b.start); const out = []; let at = 0;
    for (const h of hits) { if (h.start > at) out.push({ text: text.slice(at, h.start) }); out.push({ ...this.label(h.kind, h.value), hidden: true }); at = h.end; }
    if (at < Math.min(text.length, MAX)) out.push({ text: text.slice(at, MAX) }); return out;
  }
  mask(text) { return this.parts(text).map((p) => (p.hidden ? p.label : p.text)).join(''); }
}
export const grave = (text) => find(text).filter((h) => KINDS[h.kind].grave);
/** Everything out, for texts that everybody can read. */
export const scrub = (text) => new Hider().mask(text);
/** The server's own look. It leaves what a person may decide to show, like an address or a user name in a path. */
export const recheck = (text) => { const h = new Hider(); for (const x of find(text)) if (KINDS[x.kind].soft) h.open.add(x.value); return h.mask(text); };
