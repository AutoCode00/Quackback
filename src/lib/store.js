// What this browser remembers. Storage can be blocked, so nothing depends on it.
const KEY = 'quackback.v1', mem = {};
let data; try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = mem; }
const subs = new Set();
export const get = (k, d) => (k in data ? data[k] : d);
export function set(k, v) { data[k] = v; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} subs.forEach((f) => f(k, v)); }
export const onChange = (f) => (subs.add(f), () => subs.delete(f));
