import gsap from 'gsap';
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const narrow = () => matchMedia('(max-width: 760px)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, calm() ? Math.min(ms, 40) : ms));
export const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const bytes = (s) => new TextEncoder().encode(s).length;
let live;
/** Tells a screen reader what just happened. */
export function say(text) { live ??= document.body.appendChild(el('<div class="sr" aria-live="polite"></div>')); live.textContent = ''; setTimeout(() => (live.textContent = text), 30); }
let box;
export function toast(text, tone = '') {
  box?.remove(); box = document.body.appendChild(el(`<div class="toast ${tone}" role="status">${esc(text)}</div>`));
  gsap.fromTo(box, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: calm() ? 0 : 0.4, ease: 'back.out(1.8)' });
  const me = box; setTimeout(() => gsap.to(me, { opacity: 0, y: 10, duration: 0.25, onComplete: () => me.remove() }), 4200);
}
export async function copy(text, done) { try { await navigator.clipboard.writeText(text); toast(done); return true; } catch { toast(text); return false; } }
/** Runs `f` once the element comes into view. Returns a stop function. */
export function seen(node, f, margin = '0px 0px -18% 0px') { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); f(); } }, { rootMargin: margin }); io.observe(node); return () => io.disconnect(); }
const line = (d, w = 1.9) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const ICON = {
  out: line('M7 17L17 7M9 7h8v8'), copy: line('M9 9h10v10H9zM15 9V5H5v10h4'), menu: line('M4 8h16M4 16h16', 2.2), cross: line('M6 6l12 12M18 6L6 18', 2.2), check: line('M5 13l4.5 4.500L19 7', 2.6), up: line('M12 19V5M6 11l6-6 6 6', 2.3), again: line('M4 12a8 8 0 1 0 2.6-5.900M4 4v5h5'), lock: line('M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z'), eye: line('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.600a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.200z'), code: line('M8.5 7L3.5 12l5 5M15.5 7l5 5-5 5'), chat: line('M4 5h16v11H11l-5 4v-4H4z'), book: line('M5 4h12.500a1.5 1.5 0 0 1 1.5 1.500V20H6.500A1.5 1.5 0 0 1 5 18.500zM5 17h14M9 8h6'), down: line('M6 9.500l6 6 6-6', 2.2), hand: line('M12 20C5 15.5 3.5 12 3.5 9a4.2 4.2 0 0 1 8.5-1 4.2 4.2 0 0 1 8.5 1c0 3-1.5 6.5-8.5 11z'), wave: line('M3 9c3 0 3 3 6 3s3-3 6-3 3 3 6 3M3 15c3 0 3 3 6 3s3-3 6-3 3 3 6 3'),
  mic: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  sound: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 6v12l-4.5-3.500H4z" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path class="on" d="M15.5 9.500c1.3 1.5 1.3 3.5 0 5M18 7c2.6 3 2.6 7 0 10"/><path class="off" d="M16 9.500l5 5M21 9.500l-5 5"/></g></svg>',
};
// Our own mark: a duck in one line.
export const LOGO = '<svg class="mark" viewBox="0 0 48 40" aria-hidden="true"><path d="M4 21.500c3 1.5 7.5 1.5 11-.5 3.5-2 4.5-4.5 4.5-8.500C19.5 7 23.5 3 29 3s9 3.8 9 8.700c0 .6 0 1.1-.1 1.700l7.1 2.400c-1.5 3.2-4.8 4.3-8.7 3.5 2.7 2.2 4.2 5 4.2 8.200C40.5 33.5 35 37 25 37 12.5 37 4 32 4 21.500z" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="30.5" cy="11.5" r="1.9" fill="currentColor"/></svg>';
export const BOT_LOGO = '<svg class="botlogo" viewBox="0 0 66 105" aria-hidden="true"><path fill="currentColor" d="M16.5 0L65 27.500V48L48.5 57V37.500L16.5 19zM16.5 38L65 65.500V85.500L48.5 95V75.500L16.5 57.500zM0 67L48.5 94.5 32.5 104 0 85.500z"/></svg>';
