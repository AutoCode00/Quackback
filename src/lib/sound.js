// All sounds are made here, on the spot. No audio files. The quack only comes when you've solved something.
import { get, set } from './store.js';
let ctx, out; const on = () => get('sound', true) !== false;
const ready = () => { if (!on() || navigator.userActivation?.hasBeenActive === false) return false; try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); return true; } catch { return false; } };
function note(f, at = 0, len = 0.08, { type = 'sine', vol = 0.16, to } = {}) { const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02); }
/** A buzzing reed through two throats that open and close: a quack. */
function quack(at = 0, k = 1) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain(), len = 0.3 * k; o.type = 'sawtooth'; o.frequency.setValueAtTime(230 / k, t); o.frequency.linearRampToValueAtTime(300 / k, t + 0.05); o.frequency.exponentialRampToValueAtTime(165 / k, t + len);
  for (const [f, f2, q, v] of [[850, 520, 5, 1], [1750, 1150, 7, 0.75], [2900, 2300, 8, 0.25]]) { const b = ctx.createBiquadFilter(), a = ctx.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * 0.6, t); b.frequency.linearRampToValueAtTime(f, t + 0.06); b.frequency.exponentialRampToValueAtTime(f2, t + len); a.gain.value = v; o.connect(b).connect(a).connect(g); }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.02); g.gain.setValueAtTime(0.9, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.001, t + len); g.connect(out); o.start(t); o.stop(t + len + 0.02);
}
const S = {
  click: () => note(1500, 0, 0.03, { type: 'triangle', vol: 0.09, to: 900 }), grab: () => note(420, 0, 0.05, { type: 'triangle', vol: 0.08, to: 520 }), drop: () => note(260, 0, 0.09, { type: 'triangle', vol: 0.12, to: 150 }),
  pop: () => note(520, 0, 0.09, { vol: 0.1, to: 880 }), stop: () => { note(330, 0, 0.16, { type: 'triangle' }); note(247, 0.12, 0.26, { type: 'triangle' }); }, plop: () => { note(300, 0, 0.14, { vol: 0.22, to: 900 }); note(700, 0.1, 0.1, { vol: 0.08, to: 1300 }); },
  quack: () => { quack(0); quack(0.36, 1.12); }, kept: () => { [659, 880, 1175].forEach((f, i) => note(f, i * 0.07, 0.22, { type: 'triangle', vol: 0.12 })); },
};
export function play(name) { if (ready()) S[name]?.(); }
export const toggle = () => { set('sound', !on()); return on(); }; export { on as loud };
