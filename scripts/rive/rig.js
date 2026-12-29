// A rig names the moving parts of a character, so each movement only lists what changes.
export class Rig {
  constructor(b) { this.b = b; this.parts = {}; this.groups = {}; }
  // group: parts that one layer of the state machine owns
  part(group, name, obj, prop, rest) { this.parts[name] = { obj, prop, rest, group }; (this.groups[group] ||= []).push(name); }
  anim(group, name, frames, loop, moves = {}) {
    const keys = [];
    for (const n of this.groups[group]) {
      const q = this.parts[n], m = moves[n];
      if (m === undefined) keys.push([q.obj, q.prop, [[0, q.rest]]]);
      else if (typeof m === 'number') keys.push([q.obj, q.prop, [[0, m]]]);
      else keys.push([q.obj, q.prop, m]);
    }
    for (const n in moves) if (!this.groups[group].includes(n)) throw Error(`${name}: ${n} isn't in ${group}`);
    return this.b.anim(name, frames, loop, keys);
  }
}
// eye with a lid and a blink lid, both clipped to the white
export function eye(b, rig, parent, side, o) {
  const g = b.node(parent, { x: o.x * side, y: o.y, r: (o.r || 0) * side });
  const inner = b.node(g);
  const white = b.shape(inner, { k: 'e', w: o.w, h: o.h }, { fill: o.white || '#ffffff' });
  const look = b.node(inner);
  b.shape(look, { k: 'e', w: o.p, h: o.p * (o.ph || 1.12) }, { fill: o.iris || '#171c2b' });
  if (o.pupil) b.shape(look, { k: 'e', w: o.p * 0.55, h: o.p * 0.62 }, { fill: o.pupil });
  b.shape(look, { k: 'e', w: o.p * 0.34, x: o.p * 0.17, y: -o.p * 0.22 }, { fill: '#ffffff' });
  b.shape(look, { k: 'e', w: o.p * 0.16, x: -o.p * 0.2, y: o.p * 0.22 }, { fill: { at: [0, 0, 1, 0], stops: [[0, '#ffffff99'], [1, '#ffffff99']] } });
  const lid = b.shape(inner, { k: 'r', w: o.w * 1.7, h: o.h * 1.3, c: 6, y: -o.h * 0.65 }, { fill: o.lid, stroke: o.line, w: 3 }, { y: -o.h * 0.55 });
  const low = b.shape(inner, { k: 'e', w: o.w * 1.7, h: o.h, y: o.h * 0.5 }, { fill: o.lid }, { y: o.h * 0.55 });
  const blink = b.shape(inner, { k: 'r', w: o.w * 1.7, h: o.h * 1.3, c: 4, y: -o.h * 0.65 }, { fill: o.lid, stroke: o.line, w: 3 }, { y: -o.h * 0.6 });
  const mask = b.shape(g, { k: 'e', w: o.w, h: o.h }, {});
  b.clip(inner, mask);
  const s = side < 0 ? 'L' : 'R';
  rig.part('face', 'lid' + s, lid, 'y', -o.h * 0.55); rig.part('face', 'lidr' + s, lid, 'rotation', 0);
  rig.part('face', 'low' + s, low, 'y', o.h * 0.55);
  rig.part('face', 'big' + s, look, 'scaleX', 1); rig.part('face', 'tall' + s, look, 'scaleY', 1);
  rig.part('blink', 'bl' + s, blink, 'y', -o.h * 0.6);
  rig.part('lx', 'px' + s, look, 'x', 0); rig.part('ly', 'py' + s, look, 'y', 0);
  return { g, h: o.h, w: o.w };
}
export function blinkAnim(b, rig, h) {
  const k = [[0, -h * 0.6, 'hold'], [150, -h * 0.6, 'in'], [156, h * 0.62, 'out'], [166, -h * 0.6, 'hold'], [330, -h * 0.6, 'in'], [335, h * 0.62, 'out'], [343, -h * 0.6, 'in'], [352, h * 0.62, 'out'], [362, -h * 0.6, 'hold'], [420, -h * 0.6]];
  rig.anim('blink', 'blink', 420, 'loop', Object.fromEntries(rig.groups.blink.map((n) => [n, k.map((x) => [...x])])));
}
export const mouthLine = (rig, L, R) => { rig.part('face', 'mL', L, 'outRotation', 50); rig.part('face', 'mR', R, 'inRotation', 130); };
// the layers every character shares
export function layers(body, moods, extra = []) {
  return [
    body,
    { name: 'look x', states: [{ id: 'x', blend: 'lookX', mix: [['look left', 0], ['look right', 100]] }] },
    { name: 'look y', states: [{ id: 'y', blend: 'lookY', mix: [['look up', 0], ['look down', 100]] }] },
    { name: 'blink', states: [{ id: 'b', anim: 'blink' }] },
    { name: 'mood', states: moods.map((m, i) => ({ id: 'm' + i, anim: 'mood ' + m })), links: moods.flatMap((_, i) => moods.map((__, j) => i !== j && { from: 'm' + i, to: 'm' + j, ms: 160, when: [['mood', '=', j]] }).filter(Boolean)) },
    ...extra,
  ];
}
