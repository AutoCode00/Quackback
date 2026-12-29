// Paths on the real site (/diary/0x…), hash names in the preview (#diary).
import { PREVIEW, BASE } from '../config.js';
const PAGES = ['app', 'diary', 'pond', 'privacy'];
export const href = (page = '', arg = '') => (PREVIEW ? `#${page || 'home'}` : BASE + page + (arg ? `/${arg}` : ''));
export const here = () => { const [p, arg = ''] = (PREVIEW ? location.hash.slice(1) : location.pathname.slice(BASE.length).replace(/\/$/, '')).split('/'); return PAGES.includes(p) ? { page: p, arg } : { page: p && p !== 'home' && !PREVIEW ? 'lost' : '', arg: '' }; };
let show = () => {}, skip = false; export const onGo = (f) => (show = f);
export function go(page = '', opts = {}) { const to = href(page, opts.arg); if (PREVIEW) { if (location.hash !== to) { skip = true; location.hash = to.slice(1); } } else if (location.pathname !== to) history.pushState(null, '', to); show(page, opts); }
addEventListener('popstate', () => { if (!PREVIEW) { const h = here(); show(h.page, { arg: h.arg }); } });
addEventListener('hashchange', () => { if (skip) { skip = false; return; } if (PREVIEW) show(here().page, {}); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-go]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(a.dataset.go, { to: a.dataset.to, arg: a.dataset.arg }); });
export const link = (page, text, cls = '', extra = '') => `<a class="${cls}" data-go="${page}" href="${href(page)}" ${extra}>${text}</a>`;
