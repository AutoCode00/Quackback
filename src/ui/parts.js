// Small shared pieces: glossy buttons, bubbles, masked text, desk things.
import { el, $, $$, esc, calm, ICON } from '../lib/dom.js'; import { KINDS } from '../../shared/mask.js'; import { win } from '../lib/desk.js';
export const pill = (text, { cls = '', attr = '', tag = 'button' } = {}) => `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="pill ${cls}" ${attr}><span>${text}</span></${tag}>`;
export const tag = (t) => `<span class="tag">${t}</span>`;
/** Text with grey blocks where something was hidden. */
export const blocks = (text) => esc(text).replace(/\[hidden ([a-z ]+?) (\d+)\]/g, (m, k, n) => `<span class="mask" title="hidden ${k}">${k} ${n}</span>`);
export const bubble = (who, inner, cls = '') => `<div class="bub ${who} ${cls}"><div class="bub-b">${inner}</div><svg class="bub-t" viewBox="0 0 22 18" aria-hidden="true"><path class="f" d="M1 0C2 8 8 15 20 17 13 12 12.5 6 13 0z"/><path class="s" d="M1 1C2 8 8 15 20 17 13 12 12.5 6 13 1" fill="none"/></svg></div>`;
/** Lets a sentence grow word by word. Returns when it is done; a click on the bubble skips to the end. */
export async function speak(node, text, { each = 62, on } = {}) {
  const words = text.split(/(\s+)/); if (calm()) { node.textContent = text; return; }
  node.innerHTML = `<span class="sr">${esc(text)}</span><span aria-hidden="true">${words.map((w) => (/\s/.test(w) || !w ? w : `<i class="w">${esc(w)}</i>`)).join('')}</span>`;
  const list = $$('.w', node); let skip = false; const f = () => (skip = true); node.closest('.bub')?.addEventListener('click', f, { once: true });
  for (const w of list) { w.classList.add('on'); on?.(); if (!skip) await new Promise((r) => setTimeout(r, each + Math.min(90, w.textContent.length * 7) + (/[.?!:,]$/.test(w.textContent) ? 150 : 0))); }
}
export const FACES = ['( ^ _ ^ )', '(o_o )', '(>_<)', '¯\\_(ツ)_/¯', '( -_-)zzz', '(•_•)'];
export const face = (t) => `<span class="face">${esc(t)}</span>`;
export const sticky = (t, c = '') => `<div class="sticky ${c}">${t}</div>`;
export const folder = (c = '') => `<svg class="ico ${c}" viewBox="0 0 64 52" aria-hidden="true"><defs><linearGradient id="fo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FDDD3"/><stop offset="1" stop-color="#3DB3AA"/></linearGradient></defs><path d="M2 8a5 5 0 0 1 5-5h15l6 6h29a5 5 0 0 1 5 5v31a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" fill="#2E9A92"/><path d="M2 17h60v28a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5z" fill="url(#fo)"/><path d="M3 17.500h58" stroke="#C6F6F0" stroke-width="1.5"/></svg>`;
export const cup = () => '<svg class="ico" viewBox="0 0 76 64" aria-hidden="true"><path d="M52 20h9a11 11 0 0 1 0 22h-8" fill="none" stroke="#E2E7E4" stroke-width="6"/><path d="M8 12h46v28a18 18 0 0 1-18 18H26A18 18 0 0 1 8 40z" fill="#fff" stroke="#C9D2CD" stroke-width="1.5"/><ellipse cx="31" cy="12" rx="23" ry="7" fill="#F4F6F4" stroke="#C9D2CD" stroke-width="1.5"/><ellipse cx="31" cy="13" rx="18" ry="4.6" fill="#5B3420"/><path class="steam" d="M24 4c-3-4 3-5 0-9M36 4c-3-4 3-5 0-9" fill="none" stroke="#B9C4BE" stroke-width="2.5" stroke-linecap="round"/></svg>';
export const paper = () => '<svg class="ico" viewBox="0 0 56 52" aria-hidden="true"><path d="M8 20L18 6l14-3 14 8 7 15-6 16-16 8-17-4L4 34z" fill="#fff" stroke="#C5CEC9" stroke-width="1.5" stroke-linejoin="round"/><path d="M18 6l5 14-15 0M23 20l15-9M23 20l3 14-22 0M26 34l21-8M26 34l5 16M38 11l9 15" fill="none" stroke="#D5DCD8" stroke-width="1.5" stroke-linejoin="round"/></svg>';
export const bin = () => '<button type="button" class="binb"><svg viewBox="0 0 54 60" aria-hidden="true"><path class="trash" d="M16 14l7-9 7 6 8-6 3 9z" fill="#fff" stroke="#BFC9C4" stroke-width="1.5"/><path d="M7 14h40l-4 40a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z" fill="#E3E8E5" stroke="#AEB9B3" stroke-width="1.5"/><path d="M17 20l2 32M27 20v32M37 20l-2 32M9 28h36M10 40h34" stroke="#BFC9C4" stroke-width="1.3"/><ellipse cx="27" cy="14" rx="20.5" ry="4" fill="#F5F7F6" stroke="#AEB9B3" stroke-width="1.5"/></svg></button>';
export const sticker = (a, b = '', c = '') => `<span class="stick ${c}"><b>${a}</b>${b ? `<i>${b}</i>` : ''}</span>`;
export const alertBox = (t, ok = 'ok') => win({ title: 'error', tone: 'plain', cls: 'alert', live: true, body: `<p>${t}</p><span class="fakeok" aria-hidden="true">${ok}</span>` });
export const photo = (src, alt, w, h) => `<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}" draggable="false" loading="lazy" decoding="async">`;
/** A lesson as a small window: three lines, who, how long, how many had it too. */
export const TONES = ['t-lemon', 't-mint', 't-coral', 't-sky', 't-sand', 't-lilac', 't-rose', 't-slate'];
