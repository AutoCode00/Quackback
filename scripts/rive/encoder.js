// Writes real .riv files (Rive's binary format, version 7) from plain JS.
// Type and property numbers come from Rive's own MIT-licensed runtime source.
import { DEFS } from './defs.js';

const D = Math.PI / 180;
class Bytes {
  constructor() { this.a = new Uint8Array(4096); this.n = 0; this.f = new DataView(new ArrayBuffer(4)); }
  room(k) { if (this.n + k > this.a.length) { const b = new Uint8Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  byte(v) { this.room(1); this.a[this.n++] = v & 255; }
  uint(v) { v = v < 0 ? v >>> 0 : v; do { let b = v % 128; v = Math.floor(v / 128); if (v) b |= 128; this.byte(b); } while (v); }
  float(v) { this.f.setFloat32(0, v, true); for (let i = 0; i < 4; i++) this.byte(this.f.getUint8(i)); }
  u32(v) { for (let i = 0; i < 4; i++) this.byte((v >>> (8 * i)) & 255); }
  str(s) { const b = new TextEncoder().encode(s); this.uint(b.length); b.forEach((x) => this.byte(x)); }
  done() { return this.a.slice(0, this.n); }
}

// property lookup, walking up the class chain once
const cache = {};
function props(cls) {
  if (cache[cls]) return cache[cls];
  const d = DEFS[cls]; if (!d) return {};
  return (cache[cls] = { ...props(d.sup), ...d.props });
}

export function color(c, alpha = 1) {
  if (typeof c === 'number') return c >>> 0;
  let h = c.slice(1); if (h.length === 3) h = [...h].map((x) => x + x).join('');
  let a = Math.round(alpha * 255); if (h.length === 8) { a = parseInt(h.slice(6), 16); h = h.slice(0, 6); }
  return ((a << 24) | parseInt(h, 16)) >>> 0;
}

export class RivFile {
  constructor() { this.boards = []; this.vm = null; }
  // the view model: { name: number | '#rrggbb' }, bound to every artboard
  viewModel(name, props) { this.vm = { name, props, keys: Object.keys(props) }; return this; }
  artboard(name, w, h) { const b = new Board(name, w, h); this.boards.push(b); return b; }
  bytes() {
    const objs = [{ cls: 'Backboard', p: {} }];
    if (this.vm) {
      const { name, props: ps, keys } = this.vm, isC = (v) => typeof v === 'string';
      objs.push({ cls: 'ViewModel', p: { name } });
      for (const k of keys) objs.push({ cls: isC(ps[k]) ? 'ViewModelPropertyColor' : 'ViewModelPropertyNumber', p: { name: k } });
      objs.push({ cls: 'ViewModelInstance', p: { name: 'Default', viewModelId: 0 } });
      keys.forEach((k, i) => objs.push({ cls: isC(ps[k]) ? 'ViewModelInstanceColor' : 'ViewModelInstanceNumber', p: { viewModelPropertyId: i, propertyValue: isC(ps[k]) ? color(ps[k]) : ps[k] } }));
    }
    for (const b of this.boards) b.flatten(objs, this.vm);
    const used = new Map(), body = new Bytes();
    for (const o of objs) {
      const table = props(o.cls);
      body.uint(DEFS[o.cls].type);
      for (const [k, v] of Object.entries(o.p)) {
        const d = table[k]; if (!d) throw Error(`${o.cls} has no ${k}`);
        if (v === undefined) continue;
        const [key, type] = d; body.uint(key);
        used.set(key, { u: 0, i: 0, b: 0, s: 1, y: 1, d: 2, c: 3 }[type]);
        if (type === 'd') body.float(v); else if (type === 'c') body.u32(v); else if (type === 's') body.str(v); else if (type === 'y') { const y = new Bytes(); v.forEach((n) => y.uint(n)); body.uint(y.n); y.done().forEach((n) => body.byte(n)); }
        else if (type === 'b') body.byte(v ? 1 : 0); else body.uint(v);
      }
      body.uint(0);
    }
    const head = new Bytes();
    [...'RIVE'].forEach((c) => head.byte(c.charCodeAt(0)));
    head.uint(7); head.uint(0); head.uint(0);
    const keys = [...used.keys()].sort((a, b) => a - b);
    keys.forEach((k) => head.uint(k)); head.uint(0);
    for (let i = 0; i < keys.length; i += 4) {
      let v = 0; for (let j = 0; j < 4 && i + j < keys.length; j++) v |= used.get(keys[i + j]) << (j * 2);
      head.u32(v);
    }
    const out = new Uint8Array(head.n + body.n); out.set(head.done()); out.set(body.done(), head.n); return out;
  }
}

let uid = 0;
class Board {
  constructor(name, w, h) {
    this.root = { cls: 'Artboard', p: { name, width: w, height: h }, kids: [], id: uid++ };
    this.anims = []; this.sms = []; this.eases = new Map(); this.w = w; this.h = h;
  }
  add(cls, parent, p = {}) { const o = { cls, p, kids: [], parent: parent || this.root, id: uid++ }; o.parent.kids.push(o); return o; }
  // group: a pivot you can rotate, move and scale
  node(parent, p = {}) { return this.add('Node', parent, fix(p)); }
  shape(parent, geo, paint = {}, p = {}) {
    const s = this.add('Shape', parent, fix(p));
    for (const g of [].concat(geo)) this.geometry(s, g);
    if (paint.fill) this.paint(s, 'Fill', paint.fill);
    if (paint.stroke) this.paint(s, 'Stroke', paint.stroke, { thickness: paint.w || 4, cap: paint.cap ?? 1, join: paint.join ?? 1 });
    return s;
  }
  geometry(s, g) {
    if (typeof g === 'string') return svgPath(g).map((sub) => this.points(s, sub));
    const { k, ...p } = g;
    if (k === 'e') return this.add('Ellipse', s, { x: p.x || 0, y: p.y || 0, width: p.w, height: p.h ?? p.w, rotation: (p.r || 0) * D });
    if (k === 'r') return this.add('Rectangle', s, { x: p.x || 0, y: p.y || 0, width: p.w, height: p.h, rotation: (p.r || 0) * D, linkCornerRadius: true, cornerRadiusTL: p.c || 0 });
    if (k === 'star') return this.add('Star', s, { x: p.x || 0, y: p.y || 0, width: p.w, height: p.h ?? p.w, points: p.n || 5, innerRadius: p.i ?? 0.5, cornerRadius: p.c || 0, rotation: (p.r || 0) * D });
    throw Error('geometry ' + k);
  }
  points(s, sub) {
    const path = this.add('PointsPath', s, { isClosed: sub.closed });
    path.verts = sub.pts.map((v) => {
      const inn = v.i ? [v.i[0] - v.x, v.i[1] - v.y] : [0, 0], out = v.o ? [v.o[0] - v.x, v.o[1] - v.y] : [0, 0];
      const li = Math.hypot(...inn), lo = Math.hypot(...out);
      if (li < 1e-4 && lo < 1e-4) return this.add('StraightVertex', path, { x: v.x, y: v.y, radius: v.r || 0 });
      return this.add('CubicDetachedVertex', path, { x: v.x, y: v.y, inRotation: Math.atan2(inn[1], inn[0]), inDistance: li, outRotation: Math.atan2(out[1], out[0]), outDistance: lo });
    });
    return path;
  }
  paint(s, cls, c, extra = {}) {
    const f = this.add(cls, s, extra);
    if (typeof c === 'string') { f.color = this.add('SolidColor', f, { colorValue: color(c) }); }
    else {
      const [x0, y0, x1, y1] = c.at; const g = this.add(c.radial ? 'RadialGradient' : 'LinearGradient', f, { startX: x0, startY: y0, endX: x1, endY: y1 });
      c.stops.forEach(([pos, col], i) => this.add('GradientStop', g, { colorValue: color(col), position: pos })); f.grad = g;
    }
    s.lastPaint = f; return f;
  }
  clip(node, source) { return this.add('ClippingShape', node, { sourceId: { ref: source } }); }
  ease(name) {
    const e = { inout: [0.45, 0, 0.55, 1], out: [0.16, 1, 0.3, 1], in: [0.55, 0, 0.9, 0.4], back: [0.34, 1.56, 0.64, 1], soft: [0.37, 0, 0.63, 1] }[name] || name;
    const key = String(e);
    if (!this.eases.has(key)) this.eases.set(key, this.add('CubicEaseInterpolator', this.root, { x1: e[0], y1: e[1], x2: e[2], y2: e[3] }));
    return this.eases.get(key);
  }
  // keys: [[obj, prop, [[frame, value, ease?], ...]], ...]
  anim(name, frames, loop, keys) {
    const a = { name, frames, loop: { once: 0, loop: 1, ping: 2 }[loop] ?? 0, keys };
    for (const [, , ks] of keys) for (const k of ks) if (k[2] !== 'lin' && k[2] !== 'hold') k.e = this.ease(k[2] || 'inout');
    this.anims.push(a); return a;
  }
  machine(name, inputs, layers) { const m = { name, inputs, layers }; this.sms.push(m); return m; }
  flatten(objs, vm) {
    const path = (k) => { const i = vm.keys.indexOf(k); if (i < 0) throw Error('no data ' + k); return [0, i]; };
    const bindable = (k) => { objs.push({ cls: 'BindablePropertyNumber', p: { propertyValue: vm.props[k] } }); objs.push({ cls: 'DataBindContext', p: { propertyKey: 636, flags: 0, sourcePathIds: path(k) } }); };
    const list = [];
    const walk = (o) => { o.index = list.length; list.push(o); order(o.kids).forEach(walk); };
    // interpolators belong to no node: keep them right after the artboard
    this.root.kids.sort((a, b) => (b.cls === 'CubicEaseInterpolator') - (a.cls === 'CubicEaseInterpolator'));
    walk(this.root);
    for (const o of list) {
      const p = { ...o.p };
      for (const k in p) if (p[k] && p[k].ref) p[k] = p[k].ref.index;
      if (o.cls !== 'Artboard' && o.cls !== 'CubicEaseInterpolator') objs.push({ cls: o.cls, p: { parentId: o.parent.index, ...p } }); 
      else objs.push({ cls: o.cls, p: o.cls === 'Artboard' && this.sms.length ? { ...p, defaultStateMachineId: 0, ...(vm ? { viewModelId: 0 } : {}) } : p });
      if (o.bind) for (const [prop, k] of Object.entries(o.bind)) objs.push({ cls: 'DataBindContext', p: { propertyKey: props(o.cls)[prop][0], flags: 0, sourcePathIds: path(k) } });
    }
    this.anims.forEach((a, i) => {
      a.index = i;
      objs.push({ cls: 'LinearAnimation', p: { name: a.name, fps: 60, duration: a.frames, loopValue: a.loop } });
      const by = new Map();
      for (const [o, prop, ks] of a.keys) { if (!by.has(o)) by.set(o, []); by.get(o).push([prop, ks]); }
      for (const [o, list2] of by) {
        objs.push({ cls: 'KeyedObject', p: { objectId: o.index } });
        for (const [prop, ks] of list2) {
          const def = props(o.cls)[prop]; if (!def) throw Error(`${o.cls} can't animate ${prop}`);
          objs.push({ cls: 'KeyedProperty', p: { propertyKey: def[0] } });
          const cls = def[1] === 'c' ? 'KeyFrameColor' : def[1] === 'b' ? 'KeyFrameBool' : def[1] === 'i' ? 'KeyFrameId' : 'KeyFrameDouble';
          for (const k of ks) {
            const v = def[1] === 'c' ? color(k[1]) : prop.toLowerCase().includes('rotation') ? k[1] * D : k[1];
            const t = k[2] === 'hold' ? 0 : k[2] === 'lin' ? 1 : 2;
            objs.push({ cls, p: { frame: k[0], interpolationType: t, interpolatorId: k.e ? k.e.index : undefined, value: v } });
          }
        }
      }
    });
    for (const m of this.sms) {
      objs.push({ cls: 'StateMachine', p: { name: m.name } });
      const names = Object.keys(m.inputs);
      for (const n of names) {
        const v = m.inputs[n];
        objs.push(v === 'trigger' ? { cls: 'StateMachineTrigger', p: { name: n } } : typeof v === 'boolean' ? { cls: 'StateMachineBool', p: { name: n, value: v } } : { cls: 'StateMachineNumber', p: { name: n, value: v } });
      }
      const ref = (a) => { const x = this.anims.find((q) => q.name === a); if (!x) throw Error('no animation ' + a); return x.index; };
      for (const layer of m.layers) {
        objs.push({ cls: 'StateMachineLayer', p: { name: layer.name } });
        const states = [{ id: 'any', cls: 'AnyState' }, { id: 'entry', cls: 'EntryState' }, { id: 'exit', cls: 'ExitState' }, ...layer.states.map((s) => ({ ...s, cls: s.blend ? (vm ? 'BlendState1DViewModel' : 'BlendState1DInput') : 'AnimationState' }))];
        for (const s of states) {
          if (s.blend && vm) bindable(s.blend);
          objs.push({ cls: s.cls, p: s.blend && vm ? {} : s.blend ? { inputId: names.indexOf(s.blend) } : s.anim ? { animationId: ref(s.anim), speed: s.speed } : {} });
          if (s.blend) for (const [an, v] of s.mix) objs.push({ cls: 'BlendAnimation1D', p: { animationId: ref(an), value: v } });
          const trans = [...(s.id === 'entry' ? [{ to: layer.states[0].id }] : []), ...(layer.links || []).filter((l) => l.from === s.id)];
          for (const t of trans) {
            objs.push({ cls: 'StateTransition', p: { stateToId: states.findIndex((q) => q.id === t.to), duration: t.ms || 0, flags: t.exit ? 4 | 8 : 0, exitTime: t.exit ? 100 : 0, interpolatorId: undefined } });
            if (vm) {
              for (const [k, op, val] of t.when || []) {
                bindable(k);
                objs.push({ cls: 'TransitionViewModelCondition', p: { opValue: { '=': 0, '!=': 1, '<=': 2, '>=': 3, '<': 4, '>': 5 }[op] } });
                objs.push({ cls: 'TransitionPropertyViewModelComparator', p: {} });
                objs.push({ cls: 'TransitionValueNumberComparator', p: { value: val } });
              }
              continue;
            }
            for (const [inp, op, val] of t.when || []) {
              const kind = m.inputs[inp], id = names.indexOf(inp); if (id < 0) throw Error('no input ' + inp);
              if (kind === 'trigger') objs.push({ cls: 'TransitionTriggerCondition', p: { inputId: id } });
              else if (typeof kind === 'boolean') objs.push({ cls: 'TransitionBoolCondition', p: { inputId: id, opValue: op === 'is' ? 0 : 1 } });
              else objs.push({ cls: 'TransitionNumberCondition', p: { inputId: id, opValue: { '=': 0, '!=': 1, '<=': 2, '>=': 3, '<': 4, '>': 5 }[op], value: val } });
            }
          }
        }
      }
    }
  }
}
// Rive draws earlier siblings on top. Here the last one added is on top, as in SVG.
const seen = { Node: 1, Shape: 1, Solo: 1 };
function order(kids) { const drawn = kids.filter((k) => seen[k.cls]).reverse(); return [...kids.filter((k) => !seen[k.cls]), ...drawn]; }
function fix(p) { const q = { ...p }; if (q.r !== undefined) { q.rotation = q.r * D; delete q.r; } if (q.s !== undefined) { q.scaleX = q.scaleY = q.s; delete q.s; } return q; }

// SVG path (M L H V C S Q Z, both cases) to vertices with handles
export function svgPath(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g); let i = 0, c, x = 0, y = 0, sx = 0, sy = 0, last = null, cur = null; const subs = [];
  const n = () => parseFloat(t[i++]);
  const pt = (nx, ny) => { const v = { x: nx, y: ny }; cur.pts.push(v); x = nx; y = ny; return v; };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) c = t[i++];
    const rel = c === c.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0, C = c.toUpperCase();
    if (C === 'M') { cur = { pts: [], closed: false }; subs.push(cur); const a = n() + ox, b = n() + oy; pt(a, b); sx = a; sy = b; c = rel ? 'l' : 'L'; last = null; }
    else if (C === 'L') { pt(n() + ox, n() + oy); last = null; }
    else if (C === 'H') { pt(n() + ox, y); last = null; }
    else if (C === 'V') { pt(x, n() + oy); last = null; }
    else if (C === 'C' || C === 'S' || C === 'Q') {
      const p = cur.pts[cur.pts.length - 1]; let a, b;
      if (C === 'C') { a = [n() + ox, n() + oy]; b = [n() + ox, n() + oy]; }
      else if (C === 'S') { a = last ? [2 * x - last[0], 2 * y - last[1]] : [x, y]; b = [n() + ox, n() + oy]; }
      else { const q = [n() + ox, n() + oy]; const ex = n() + ox, ey = n() + oy; a = [x + (q[0] - x) * 2 / 3, y + (q[1] - y) * 2 / 3]; b = [ex + (q[0] - ex) * 2 / 3, ey + (q[1] - ey) * 2 / 3]; p.o = a; const v = pt(ex, ey); v.i = b; last = null; continue; }
      p.o = a; const v = pt(n() + ox, n() + oy); v.i = b; last = b;
    } else if (C === 'Z') {
      cur.closed = true; const f = cur.pts[0], l = cur.pts[cur.pts.length - 1];
      if (cur.pts.length > 2 && Math.hypot(f.x - l.x, f.y - l.y) < 0.01) { f.i = l.i; cur.pts.pop(); }
      x = sx; y = sy; last = null;
    } else throw Error('path ' + c);
  }
  return subs;
}
