// Puts Morris on the page. The Rive file does the acting; we only write values into its view model.
import { asset } from '../config.js';
import { calm } from './dom.js';
// The words come first; the acting is loaded after them. The preview carries the file inside, because its host serves .riv as a download.
let kit; const load = () => (kit ??= Promise.all([import('@rive-app/canvas'), import('virtual:morris').then(({ default: d }) => (d ? Uint8Array.from(atob(d), (c) => c.charCodeAt(0)).buffer : fetch(asset('morris.riv')).then((r) => { if (!r.ok) throw new Error('morris'); return r.arrayBuffer(); })))]).then(([m, file]) => { const rive = m.Rive ? m : m.default; rive.RuntimeLoader.setWasmUrl(asset('rive.wasm')); return { rive, file }; }));
const live = new Set();
/** 0 to 23, and 24 to 28 for the small hours, so "late" is one simple question. */
let pretend = null; export const hour = () => { const h = pretend ?? new Date().getHours(); return h < 5 ? h + 24 : h; };
export const setHour = (h) => { pretend = h; live.forEach((g) => g.set({ hour: hour() })); };
const pose = (v) => (v.state === 3 ? 'proud' : v.state === 2 ? 'asking' : v.state === 1 ? 'thinking' : v.typing ? 'listening' : v.hour >= 23 ? 'asleep' : v.idleSeconds >= 120 ? 'patient' : v.lookX > 70 ? 'following' : 'floating');

export class Morris {
  constructor(host, values = {}) {
    this.host = host; host.classList.add('morris'); host.setAttribute('aria-hidden', 'true');
    this.v = { state: 0, typing: 0, idleSeconds: 0, hour: hour(), lookX: 50, lookY: 50, ...values };
    this.still(); live.add(this);
    if (!calm()) this.start().catch(() => {});
  }
  // The still pose shows first, stays if motion is off, and stands in where WebAssembly is forbidden.
  still() { if (this.on) return; const p = pose(this.v); if (this.p === p) return; this.p = p; if (!this.img) { this.img = new Image(); this.img.alt = ''; this.host.append(this.img); } this.img.src = asset(`still/${p}.webp`); }
  async start() {
    const { rive, file } = await load(); if (this.dead) return;
    const c = document.createElement('canvas'); this.c = c; this.size();
    await new Promise((ok, no) => {
      this.r = new rive.Rive({ buffer: file.slice(0), canvas: c, stateMachine: 'Morris', autoplay: true, autoBind: true, layout: new rive.Layout({ fit: rive.Fit.Contain, alignment: rive.Alignment.Center }), onLoad: ok, onLoadError: no });
      setTimeout(() => no(new Error('slow')), 9000);
    });
    if (this.dead) return this.r.cleanup();
    this.vm = this.r.viewModelInstance; if (!this.vm) throw new Error('no view model');
    this.on = true; for (const k in this.v) this.write(k);
    this.host.append(c); requestAnimationFrame(() => this.img?.remove());
    this.ro = new ResizeObserver(() => { if (this.size()) this.r?.resizeToCanvas(); }); this.ro.observe(this.host);
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; this.run(); }, { rootMargin: '60px' }); this.io.observe(this.host);
  }
  run() { if (this.on) this.seen && !document.hidden ? this.r.startRendering() : this.r.stopRendering(); }
  size() { const w = this.host.clientWidth || 120, h = this.host.clientHeight || 120, d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d); if (this.c.width === W && this.c.height === H) return false; this.c.width = W; this.c.height = H; return true; }
  write(k) { const p = this.vm.number(k); if (p) p.value = this.v[k]; }
  set(o) { Object.assign(this.v, o); if (this.on) for (const k in o) this.write(k); else this.still(); return this; }
  look(x, y) { if (!this.on || !this.seen) return; const r = this.host.getBoundingClientRect(), f = (d) => 50 + 50 * Math.tanh(d / 240); this.goal = [f(x - r.left - r.width / 2), f(y - r.top - r.height / 2)]; }
  step() { if (!this.on || !this.seen || this.noLook) return; const g = this.goal || [50, 50]; for (const [k, t] of [['lookX', g[0]], ['lookY', g[1]]]) if (Math.abs(this.v[k] - t) > 0.4) this.set({ [k]: this.v[k] + (t - this.v[k]) * 0.14 }); }
  /** Two turns and a quack. The page plays the sound. */
  proud() { clearTimeout(this.pt); this.set({ state: 0 }); requestAnimationFrame(() => requestAnimationFrame(() => this.set({ state: 3, typing: 0, idleSeconds: 0 }))); this.pt = setTimeout(() => this.v.state === 3 && this.set({ state: 0 }), 4200); }
  destroy() { this.dead = true; live.delete(this); this.ro?.disconnect(); this.io?.disconnect(); if (this.on) try { this.r.cleanup(); } catch {} this.on = false; this.host.replaceChildren(); }
}
export const freeze = () => live.forEach((g) => g.r?.stopRendering()), thaw = () => live.forEach((g) => g.run()); // for taking pictures in tests
let rest;
const aim = (e) => { live.forEach((g) => g.look(e.clientX, e.clientY)); clearTimeout(rest); rest = setTimeout(() => live.forEach((g) => (g.goal = null)), 2500); };
addEventListener('pointermove', aim, { passive: true }); addEventListener('pointerdown', aim, { passive: true });
document.addEventListener('visibilitychange', () => live.forEach((g) => g.run()));
(function tick() { live.forEach((g) => g.step()); requestAnimationFrame(tick); })();
