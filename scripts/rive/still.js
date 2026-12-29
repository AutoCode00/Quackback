// The same drawing as a still SVG: small portraits, and what people see if Rive can't start.
let n = 0;
export function still(board, cls = '') {
  const defs = [], uid = 's' + (n++);
  const T = (p) => { const t = []; if (p.x || p.y) t.push(`translate(${p.x || 0} ${p.y || 0})`); if (p.rotation) t.push(`rotate(${(p.rotation * 180 / Math.PI).toFixed(2)})`); if ((p.scaleX ?? 1) !== 1 || (p.scaleY ?? 1) !== 1) t.push(`scale(${p.scaleX ?? 1} ${p.scaleY ?? 1})`); return t.length ? ` transform="${t.join(' ')}"` : ''; };
  const hex = (c) => ['#' + (c & 0xffffff).toString(16).padStart(6, '0'), (c >>> 24) / 255];
  const geo = (s, attr) => s.kids.map((k) => {
    const p = k.p;
    if (k.cls === 'Ellipse') return `<ellipse rx="${p.width / 2}" ry="${p.height / 2}"${T(p)} ${attr}/>`;
    if (k.cls === 'Rectangle') return `<rect x="${-p.width / 2}" y="${-p.height / 2}" width="${p.width}" height="${p.height}" rx="${Math.min(p.cornerRadiusTL, p.width / 2, p.height / 2)}"${T(p)} ${attr}/>`;
    if (k.cls === 'PointsPath') {
      const v = k.verts, P = (q) => { const r = q.p; return { x: r.x, y: r.y, i: [r.x + Math.cos(r.inRotation || 0) * (r.inDistance || 0), r.y + Math.sin(r.inRotation || 0) * (r.inDistance || 0)], o: [r.x + Math.cos(r.outRotation || 0) * (r.outDistance || 0), r.y + Math.sin(r.outRotation || 0) * (r.outDistance || 0)] }; }, q = v.map(P), f = (a) => a.map((z) => +z.toFixed(1)).join(' ');
      let d = `M${f([q[0].x, q[0].y])}`; for (let i = 1; i < q.length; i++) d += `C${f(q[i - 1].o)} ${f(q[i].i)} ${f([q[i].x, q[i].y])}`;
      if (p.isClosed) d += `C${f(q[q.length - 1].o)} ${f(q[0].i)} ${f([q[0].x, q[0].y])}Z`; return `<path d="${d}" ${attr}/>`;
    } return '';
  }).join('');
  const paint = (f) => {
    const c = f.kids[0]; if (c.cls === 'SolidColor') return hex(c.p.colorValue);
    const id = `${uid}g${defs.length}`, p = c.p, stops = c.kids.map((s) => { const [h, a] = hex(s.p.colorValue); return `<stop offset="${s.p.position}" stop-color="${h}" stop-opacity="${a.toFixed(2)}"/>`; }).join('');
    defs.push(c.cls === 'RadialGradient' ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${p.startX}" cy="${p.startY}" r="${Math.hypot(p.endX - p.startX, p.endY - p.startY)}">${stops}</radialGradient>` : `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${p.startX}" y1="${p.startY}" x2="${p.endX}" y2="${p.endY}">${stops}</linearGradient>`);
    return [`url(#${id})`, 1];
  };
  const draw = (o) => {
    let inner = '';
    if (o.cls === 'Shape') for (const f of o.kids) { if (f.cls === 'Fill') { const [c, a] = paint(f); inner += geo(o, `fill="${c}"${a < 1 ? ` fill-opacity="${a.toFixed(2)}"` : ''}`); } if (f.cls === 'Stroke') { const [c, a] = paint(f); inner += geo(o, `fill="none" stroke="${c}" stroke-width="${f.p.thickness}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${a.toFixed(2)}"`); } }
    for (const k of o.kids) if (k.cls === 'Node' || k.cls === 'Shape') inner += draw(k);
    const cl = o.kids.find((k) => k.cls === 'ClippingShape'); let clip = '';
    if (cl) { const id = `${uid}c${defs.length}`; defs.push(`<clipPath id="${id}">${geo(cl.p.sourceId.ref, '')}</clipPath>`); clip = ` clip-path="url(#${id})"`; }
    const op = (o.p.opacity ?? 1) < 1 ? ` opacity="${o.p.opacity}"` : '';
    return inner ? `<g${T(o.p)}${clip}${op}>${inner}</g>` : '';
  };
  const body = board.root.kids.map(draw).join('');
  return `<svg class="still ${cls}" viewBox="0 0 ${board.w} ${board.h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${defs.join('')}</defs>${body}</svg>`;
}
