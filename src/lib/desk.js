// Windows with weight: they can be picked up, thrown, rolled up, made bigger and thrown away. The bin gives everything back.
import gsap from 'gsap'; import { Draggable } from 'gsap/Draggable'; import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { $, $$, el, esc, calm } from './dom.js'; import { play } from './sound.js';
gsap.registerPlugin(Draggable, InertiaPlugin); gsap.config({ nullTargetWarn: false }); export { gsap };
const LIGHTS = '<span class="lights"><button type="button" class="l1" aria-label="Throw this window away"></button><button type="button" class="l2" aria-label="Roll this window up"></button><button type="button" class="l3" aria-label="Make this window bigger"></button></span>', STILL = '<span class="lights" aria-hidden="true"><i class="l1"></i><i class="l2"></i><i class="l3"></i></span>';
/** A window. `live` ones have buttons that work. */
export const win = ({ title = '', body, tone = '', cls = '', live = false, extra = '', tag = 'div' }) => `<${tag} class="win ${tone} ${cls}" ${extra}><div class="bar">${live ? LIGHTS : STILL}${title ? `<span class="bar-t">${title}</span>` : ''}</div><div class="in">${body}</div></${tag}>`;
/** Something on the desk, at x (from the middle) and y (from the top), with its file name below. */
export const thing = ({ x, y, w, r = 0, name = '', html, cls = '', label = '', mx, my, mw }) => `<figure class="thing ${cls}" style="--x:${x}px;--y:${y}px;${w ? `--w:${w}px;` : ''}${mx == null ? '' : `--mx:${mx}%;--my:${my}px;`}${mw ? `--mw:${mw}px;` : ''}" data-r="${r}" ${label ? `tabindex="0" role="group" aria-label="${esc(label)}"` : ''}>${html}${name ? `<figcaption>${esc(name)}</figcaption>` : ''}</figure>`;
let top = 20;
export function desk(host, { bin, bounds = host } = {}) {
  const things = $$('.thing', host), gone = new Set(), drags = [], raise = (t) => (t.style.zIndex = ++top);
  const count = () => bin && (bin.dataset.n = gone.size || '', bin.setAttribute('aria-label', gone.size ? `Bin with ${gone.size} windows in it. Press to get them back.` : 'The bin is empty'));
  for (const t of things) {
    gsap.set(t, { rotation: Number(t.dataset.r) || 0 });
    if (!t.classList.contains('stuck')) drags.push(...Draggable.create(t, {
      type: 'x,y', bounds, edgeResistance: 0.72, inertia: !calm(), throwResistance: 2600, maxDuration: 1.1, minimumMovement: 4, zIndexBoost: false, dragClickables: false, allowContextMenu: true, cursor: 'grab', activeCursor: 'grabbing',
      onPress() { raise(t); play('grab'); t.classList.add('held'); if (!calm()) gsap.to(t, { scale: 1.03, duration: 0.18, ease: 'power2.out' }); }, onRelease() { t.classList.remove('held'); play('drop'); gsap.to(t, { scale: 1, duration: calm() ? 0 : 0.35, ease: 'back.out(2)' }); },
      // A window leans into the direction it is pulled.
      onDrag() { if (!calm()) gsap.to(t, { rotation: (Number(t.dataset.r) || 0) + gsap.utils.clamp(-7, 7, this.deltaX * 0.55), duration: 0.25, overwrite: 'auto' }); }, onDragEnd() { gsap.to(t, { rotation: Number(t.dataset.r) || 0, duration: calm() ? 0 : 0.7, ease: 'elastic.out(1, 0.5)' }); },
    }));
    t.addEventListener('keydown', (e) => { if (e.target !== t) return; const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!d) return; e.preventDefault(); raise(t); gsap.to(t, { x: `+=${d[0]}`, y: `+=${d[1]}`, duration: calm() ? 0 : 0.18 }); });
    $('button.l1', t)?.addEventListener('click', () => { play('drop'); raise(t); const x = Number(gsap.getProperty(t, 'x')), y = Number(gsap.getProperty(t, 'y')), done = () => { t.style.visibility = 'hidden'; gsap.set(t, { x, y, rotation: Number(t.dataset.r) || 0, opacity: 1 }); gone.add(t); count(); }; if (calm()) return done(); gsap.timeline({ onComplete: done }).to(t, { y: y - 26, rotation: '-=5', duration: 0.16, ease: 'power2.out' }).to(t, { y: y + 760, rotation: '+=38', x: x + 60, duration: 0.7, ease: 'power2.in' }).to(t, { opacity: 0, duration: 0.15 }, '-=0.15'); });
    $('button.l2', t)?.addEventListener('click', (e) => { play('click'); const inn = $('.in', t), shut = t.classList.toggle('rolled'); e.currentTarget.setAttribute('aria-pressed', shut); if (calm()) { inn.style.height = shut ? '0px' : ''; return; } if (shut) gsap.fromTo(inn, { height: inn.offsetHeight }, { height: 0, duration: 0.32, ease: 'power3.inOut' }); else { inn.style.height = ''; const h = inn.offsetHeight; gsap.fromTo(inn, { height: 0 }, { height: h, duration: 0.42, ease: 'back.out(1.3)', onComplete: () => (inn.style.height = '') }); } });
    $('button.l3', t)?.addEventListener('click', (e) => { play('pop'); raise(t); const on = t.classList.toggle('big'); e.currentTarget.setAttribute('aria-pressed', on); gsap.to($('.win', t), { scale: on ? 1.45 : 1, duration: calm() ? 0 : 0.5, ease: on ? 'back.out(1.5)' : 'power3.out' }); });
  }
  bin?.addEventListener('click', () => { if (!gone.size) return play('click'); play('pop'); let i = 0; for (const t of gone) { t.style.visibility = ''; if (!calm()) gsap.fromTo(t, { scale: 0.2, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, delay: i++ * 0.07, ease: 'back.out(1.8)' }); } gone.clear(); count(); }); count();
  return { things, kill() { drags.forEach((d) => d.kill()); gsap.killTweensOf(things); } };
}
/** Things fall onto the desk and bounce, one after the other. */
export function rain(things, { delay = 0 } = {}) { if (calm()) return Promise.resolve(); return new Promise((ok) => gsap.from(things, { y: (i, t) => `-=${t.offsetTop + t.offsetHeight + 160}`, rotation: (i) => (i % 2 ? 24 : -20), duration: 1.05, ease: 'bounce.out', stagger: { each: 0.055, from: 'random' }, delay, onComplete: ok })); }

/** Drops that fly, land on whatever is there, run down a little and dry. */
export function splash(host, x, y, { n = 46, power = 1 } = {}) {
  if (calm()) return; const c = host.appendChild(el('<canvas class="wet" aria-hidden="true"></canvas>')), d = Math.min(devicePixelRatio || 1, 2), w = host.clientWidth, h = host.clientHeight, g = c.getContext('2d'); c.width = w * d; c.height = h * d; g.scale(d, d);
  const drops = Array.from({ length: n }, () => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = (7 + Math.random() * 15) * power; return { x: x + (Math.random() - 0.5) * 120, y, vx: Math.cos(a) * v * 1.35, vy: Math.sin(a) * v, r: 2 + Math.random() * 5.5, stick: 16 + Math.random() * 46, t: 0, run: Math.random() * 0.7 }; }); let raf;
  const step = () => { g.clearRect(0, 0, w, h); let on = false; for (const p of drops) { p.t++; if (p.t < p.stick) { p.vy += 0.42; p.x += p.vx; p.y += p.vy; } else if (p.t > p.stick + 30) p.y += p.run * 0.4; const life = 1 - Math.max(0, p.t - p.stick - 90) / 70; if (life <= 0 || p.x < -20 || p.x > w + 20 || p.y > h) continue; on = true; g.globalAlpha = Math.min(1, life); const s = p.t < p.stick ? 1 : 1.25; g.beginPath(); g.ellipse(p.x, p.y, p.r * s, p.r * (p.t < p.stick ? 1.25 : 1.05), 0, 0, 7); const q = g.createLinearGradient(0, p.y - p.r, 0, p.y + p.r); q.addColorStop(0, '#E9FFFCcc'); q.addColorStop(1, '#4FBFBAcc'); g.fillStyle = q; g.fill(); g.beginPath(); g.arc(p.x - p.r * 0.3, p.y - p.r * 0.35, p.r * 0.28, 0, 7); g.fillStyle = '#fff'; g.fill(); } if (on) raf = requestAnimationFrame(step); else c.remove(); }; step(); return () => { cancelAnimationFrame(raf); c.remove(); };
}
/** Still water that answers the cursor with rings. */
export function water(host) {
  const c = el('<canvas class="water" aria-hidden="true"></canvas>'); host.prepend(c); const g = c.getContext('2d'), rings = []; let w = 0, h = 0, raf = 0, on = false, lx = 0, ly = 0, t0 = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = host.clientWidth; h = host.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); }, add = (x, y, k = 1) => { if (rings.length < 26) rings.push({ x, y, t: 0, k }); if (on && !raf && !calm()) raf = requestAnimationFrame(draw); };
  function draw() { raf = 0; g.clearRect(0, 0, w, h); for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += 0.016; if (r.t > 1.7) { rings.splice(i, 1); continue; } const p = r.t / 1.7, R = (14 + 130 * Math.pow(p, 0.6)) * r.k; for (const [o, a] of [[0, 0.75], [16, 0.38]]) if (R - o > 4) { g.beginPath(); g.ellipse(r.x, r.y, R - o, (R - o) * 0.3, 0, 0, 7); g.strokeStyle = `rgba(255,255,255,${a * (1 - p)})`; g.lineWidth = 2.4 * (1 - p) + 0.4; g.stroke(); } } if (rings.length && on) raf = requestAnimationFrame(draw); }
  const move = (e) => { const b = host.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (Math.hypot(x - lx, y - ly) > 34 && performance.now() - t0 > 70) { lx = x; ly = y; t0 = performance.now(); add(x, y, 0.55); } }; host.addEventListener('pointermove', move, { passive: true });
  const ro = new ResizeObserver(size), io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && rings.length && !raf) raf = requestAnimationFrame(draw); }); ro.observe(host); io.observe(host); size(); return { add, kill() { ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); host.removeEventListener('pointermove', move); c.remove(); } };
}
