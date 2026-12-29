// Morris, a rubber duck with a tie. He is slightly too serious about his job.
// Everything he does is driven by the view model "Morris" (Rive data binding):
//   state        0 at rest, 1 thinking, 2 asking (the beak moves), 3 proud (two turns, one quack)
//   typing       0 no, 1 you're typing (he listens, head tilted), 2 you typed a full stop (he nods)
//   idleSeconds  from 120 on he turns round and polishes a feather
//   hour         0 to 23, and 24 to 28 for the small hours. From 23 on he wears a nightcap, and falls asleep when nothing happens
//   lookX, lookY 0..100: where he looks
import { Rig } from './rig.js';
export const DATA = { state: 0, typing: 0, idleSeconds: 0, hour: 12, lookX: 50, lookY: 50 };
const C = { hi: '#FFF08A', y: '#FFD42E', y2: '#FFBE12', dk: '#EE9A00', lid: '#FFCC20', beak: '#FF8A3A', beak2: '#F1601A', beakD: '#C9430C', mouth: '#7A1D10', ink: '#1C1B22', tie: '#137C74', tie2: '#0B5A55', water: '#8FE0D8', water2: '#4FBFBA', cap: '#3E6BD6', cap2: '#2C4FB0', white: '#FFFFFF' };
const lin = (x0, y0, x1, y1, ...s) => ({ at: [x0, y0, x1, y1], stops: s }), rad = (x0, y0, x1, y1, ...s) => ({ radial: true, ...lin(x0, y0, x1, y1, ...s) });

export function morris(F) {
  const b = F.artboard('Morris', 640, 640), rig = new Rig(b), P = (n, o, p, r) => rig.part('body', n, o, p, r);
  // the puddle and its rings
  const pud = b.node(null, { x: 320, y: 530 });
  const ring = (n) => { const r = b.shape(pud, { k: 'e', w: 300, h: 76 }, { stroke: '#5CC9C4', w: 5 }, { opacity: 0 }); P(`r${n}o`, r, 'opacity', 0); P(`r${n}x`, r, 'scaleX', 1); P(`r${n}y`, r, 'scaleY', 1); };
  ring(1); ring(2);
  const pool = b.shape(pud, { k: 'e', w: 400, h: 112 }, { fill: lin(0, -56, 0, 56, [0, '#BDF0EA'], [1, '#7FD8D1']) }); P('pox', pool, 'scaleX', 1); P('poy', pool, 'scaleY', 1);
  b.shape(pud, { k: 'e', w: 250, h: 50, y: 6 }, { fill: '#2C8F8A33' });

  // everything that floats
  const all = b.node(null, { x: 320, y: 530 }); P('x', all, 'x', 320); P('y', all, 'y', 530); P('rot', all, 'rotation', 0);
  const turn = b.node(all); P('sx', turn, 'scaleX', 1); P('sy', turn, 'scaleY', 1);
  // tail, seen from the front it peeks out on the left
  const tail = b.node(turn, { x: -104, y: -84 }); P('ta', tail, 'rotation', 0); P('to', tail, 'opacity', 1);
  b.shape(tail, 'M20 40 C-30 34 -74 2 -82 -46 C-84 -60 -70 -64 -60 -56 C-34 -36 0 -34 34 -30 Z', { fill: lin(-60, -50, 0, 40, [0, C.y], [1, C.dk]) });
  // body
  const body = b.node(turn);
  b.shape(body, 'M0 -196 C84 -196 158 -150 160 -78 C162 -14 98 22 0 22 C-98 22 -162 -14 -160 -78 C-158 -150 -84 -196 0 -196 Z', { fill: rad(-44, -128, 170, 60, [0, C.hi], [0.3, C.y], [0.72, C.y2], [1, C.dk]) });
  b.shape(body, { k: 'e', w: 64, h: 24, x: -84, y: -116, r: -38 }, { fill: '#FFFFFFB0' }); b.shape(body, { k: 'e', w: 16, h: 13, x: -118, y: -84, r: -38 }, { fill: '#FFFFFF90' });
  // his back, only seen while he is turned round
  const back = b.node(turn, { opacity: 0 }); P('ba', back, 'opacity', 0);
  b.shape(back, 'M-46 -44 C-34 -88 -12 -124 0 -138 C12 -124 34 -88 46 -44 C32 -28 -32 -28 -46 -44 Z', { fill: lin(0, -138, 0, -30, [0, C.hi], [1, C.y2]), stroke: '#E39A00', w: 4 });
  // the tie
  const tie = b.node(turn, { x: 0, y: -146 }); P('tio', tie, 'opacity', 1); P('tir', tie, 'rotation', 0);
  b.shape(tie, 'M-13 14 L13 14 L24 78 L0 104 L-24 78 Z', { fill: lin(0, 14, 0, 104, [0, C.tie], [1, C.tie2]) }); b.shape(tie, 'M-20 60 L21 60 L23 72 L-23 72 Z', { fill: '#FFFFFF38' }); b.shape(tie, { k: 'r', w: 40, h: 26, c: 9, y: 4 }, { fill: C.tie2 });
  // wings, turned from the shoulder
  for (const s of [-1, 1]) { const w = b.node(turn, { x: 132 * s, y: -112, r: 0 }), n = s < 0 ? 'L' : 'R'; P('w' + n, w, 'rotation', 0); b.shape(w, `M${-10 * s} -26 C${40 * s} -30 ${64 * s} 4 ${62 * s} 48 C${60 * s} 70 ${34 * s} 74 ${10 * s} 58 C${-14 * s} 42 ${-26 * s} -20 ${-10 * s} -26 Z`, { fill: lin(0, -26, 0, 70, [0, C.y], [1, C.dk]), stroke: '#E9A20A', w: 4 }); b.shape(w, `M${22 * s} 52 C${34 * s} 48 ${42 * s} 40 ${46 * s} 28`, { stroke: '#E39A00', w: 5 }); }
  // the feather he polishes
  const fe = b.node(turn, { x: 176, y: -150, opacity: 0, r: 18 }); P('feo', fe, 'opacity', 0); P('fer', fe, 'rotation', 18);
  b.shape(fe, 'M0 44 C-26 14 -22 -40 6 -74 C30 -40 28 16 0 44 Z', { fill: lin(0, -74, 0, 44, [0, '#FFFFFF'], [1, '#FFE99A']), stroke: '#E9B93A', w: 4 }); b.shape(fe, 'M4 -48 C2 -10 0 20 -3 70', { stroke: '#D79A1E', w: 5 });

  // head, turned from the neck
  const neck = b.node(turn, { x: 0, y: -186 }); P('hr', neck, 'rotation', 0); P('hy', neck, 'y', -186); P('hx', neck, 'x', 0);
  const lean = b.node(neck); rig.part('lx', 'le', lean, 'rotation', 0);
  const tuft = b.node(lean, { y: -196 }); P('tu', tuft, 'rotation', 0); rig.part('lx', 'tx', tuft, 'x', 0);
  b.shape(tuft, 'M-20 18 C-30 -10 -22 -34 2 -48 C-4 -28 4 -20 8 -8 C14 -22 26 -28 40 -26 C28 -16 26 2 18 18 Z', { fill: lin(0, -48, 0, 18, [0, C.hi], [1, C.y2]) });
  b.shape(lean, { k: 'e', w: 256, h: 236, y: -86 }, { fill: rad(-40, -130, 140, 40, [0, C.hi], [0.32, C.y], [0.74, C.y2], [1, C.dk]) });
  const shine = b.node(lean); rig.part('lx', 'shx', shine, 'x', 0); b.shape(shine, { k: 'e', w: 62, h: 30, x: -66, y: -154, r: -34 }, { fill: '#FFFFFFC8' }); b.shape(shine, { k: 'e', w: 16, h: 13, x: -100, y: -124, r: -34 }, { fill: '#FFFFFFA0' });

  // the face slides over the head, so turning looks round
  const face = b.node(lean, { y: -86 }); P('fo', face, 'opacity', 1); const fx = b.node(face), fy = b.node(fx); rig.part('lx', 'fx', fx, 'x', 0); rig.part('ly', 'fy', fy, 'y', 0);
  const cheeks = b.node(face); rig.part('lx', 'cx', cheeks, 'x', 0); for (const s of [-1, 1]) b.shape(cheeks, { k: 'e', w: 42, h: 25, x: 84 * s, y: 27 }, { fill: '#FF9A5A78' });
  // beak: mouth and lower half first, the upper half covers them
  const jaw = b.node(fy, { y: 30 }); P('jy', jaw, 'y', 30); P('js', jaw, 'scaleY', 1);
  b.shape(jaw, 'M-46 -4 C-40 34 40 34 46 -4 Z', { fill: C.beakD }); b.shape(jaw, 'M-38 -8 C-32 20 32 20 38 -8 Z', { fill: C.mouth }); b.shape(jaw, { k: 'e', w: 36, h: 14, y: 8 }, { fill: '#E8604C' });
  const bill = b.node(fy, { y: 22 }); P('by', bill, 'y', 22); P('bx', bill, 'scaleX', 1);
  b.shape(bill, 'M-64 8 C-66 -8 -44 -26 -18 -28 C-8 -29 8 -29 18 -28 C44 -26 66 -8 64 8 C62 20 34 14 0 14 C-34 14 -62 20 -64 8 Z', { fill: lin(0, -28, 0, 18, [0, '#FFA45C'], [0.45, C.beak], [1, C.beak2]) });
  b.shape(bill, { k: 'e', w: 40, h: 9, x: -14, y: -15, r: -5 }, { fill: '#FFFFFF90' }); for (const s of [-1, 1]) b.shape(bill, { k: 'e', w: 7, h: 5, x: 11 * s, y: -9, r: 20 * s }, { fill: C.beakD });
  // eyes
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R', e = b.node(fy, { x: 54 * s, y: -36 }), inn = b.node(e); P('ey' + n, e, 'scaleY', 1); P('ex' + n, e, 'scaleX', 1); P('in' + n, inn, 'opacity', 1);
    b.shape(inn, { k: 'e', w: 58, h: 68 }, { fill: lin(0, -34, 0, 34, [0, '#E9F1F2'], [0.4, C.white]) });
    const px = b.node(inn), py = b.node(px), pw = b.node(py); rig.part('lx', 'px' + n, px, 'x', 0); rig.part('ly', 'py' + n, py, 'y', 0); P('pwx' + n, pw, 'x', 0); P('pwy' + n, pw, 'y', 0);
    b.shape(pw, { k: 'e', w: 38, h: 46 }, { fill: C.ink }); b.shape(pw, { k: 'e', w: 14, h: 17, x: 6, y: -11 }, { fill: C.white }); b.shape(pw, { k: 'e', w: 7, h: 8, x: -8, y: 11 }, { fill: '#FFFFFFB0' });
    const lid = b.shape(inn, { k: 'r', w: 90, h: 90, c: 10, y: -45 }, { fill: C.lid }, { y: -40 }); P('li' + n, lid, 'y', -40); P('lr' + n, lid, 'rotation', 0);
    const low = b.shape(inn, { k: 'e', w: 90, h: 60, y: 30 }, { fill: C.lid }, { y: 40 }); P('lo' + n, low, 'y', 40);
    const bl = b.shape(inn, { k: 'r', w: 90, h: 90, c: 10, y: -45 }, { fill: C.lid }, { y: -40 }); rig.part('blink', 'bl' + n, bl, 'y', -40);
    b.clip(inn, b.shape(e, { k: 'e', w: 58, h: 68 }, {}));
    // closed eyes are a line, or you'd see only yellow
    const shut = b.shape(e, 'M-24 6 C-14 20 14 20 24 6', { stroke: '#8A5200', w: 7 }, { opacity: 0 }); P('sh' + n, shut, 'opacity', 0); const happy = b.shape(e, 'M-24 14 C-14 -14 14 -14 24 14', { stroke: '#4A2D00', w: 9 }, { opacity: 0 }); P('ha' + n, happy, 'opacity', 0);
    // the eyebrows do the being serious
    const br = b.node(fy, { x: 54 * s, y: -84, r: -8 * s }); P('br' + n, br, 'rotation', -8 * s); P('bry' + n, br, 'y', -84); b.shape(br, { k: 'r', w: 50, h: 14, c: 7 }, { fill: '#5A3A0C' });
  }
  // nightcap
  const cap = b.node(lean, { y: -176, opacity: 0 }); rig.part('cap', 'co', cap, 'opacity', 0); rig.part('cap', 'cy', cap, 'y', -230); rig.part('cap', 'cr', cap, 'rotation', -14);
  b.shape(cap, 'M-104 12 C-96 -58 -30 -112 44 -98 C98 -88 134 -40 142 20 C116 -14 88 -26 62 -18 C84 -4 98 6 104 14 Z', { fill: lin(0, -110, 0, 20, [0, '#5D8BF0'], [1, C.cap2]) });
  for (const [x, y, r] of [[-46, -30, 9], [8, -64, 10], [52, -52, 7], [4, -18, 7], [96, -30, 7]]) b.shape(cap, { k: 'star', w: r * 2.6, h: r * 2.6, n: 5, i: 0.5, c: 2, x, y }, { fill: '#FFE68A' });
  b.shape(cap, { k: 'e', w: 40, h: 40, x: 144, y: 30 }, { fill: C.white }); b.shape(cap, { k: 'r', w: 224, h: 36, c: 18, y: 12, r: 0 }, { fill: lin(0, -6, 0, 30, [0, '#FFFFFF'], [1, '#DDE6F5']) });

  // the water in front of him
  const front = b.node(null, { x: 320, y: 530 }); P('fw', front, 'scaleX', 1);
  b.shape(front, 'M-200 0 C-170 -8 -152 -18 -132 -14 C-104 -8 -92 6 -62 8 C-30 10 -22 0 0 0 C24 0 34 10 64 8 C94 6 106 -10 134 -14 C154 -16 172 -8 200 0 C200 32 112 56 0 56 C-112 56 -200 32 -200 0 Z', { fill: lin(0, -16, 0, 56, [0, '#A9EAE3F0'], [1, '#6FCFC9FF']) });
  b.shape(front, 'M-118 26 C-84 36 -52 38 -22 38', { stroke: '#FFFFFFB8', w: 6 }); b.shape(front, 'M10 38 C22 38 30 37 40 36', { stroke: '#FFFFFFB8', w: 6 });
  // bubbles while he thinks, z's while he sleeps, drops and sparks when you did it
  for (const [i, x, w] of [[1, 214, 26], [2, 430, 18], [3, 452, 32]]) { const n = b.node(null, { x, y: 520, opacity: 0 }); P(`b${i}y`, n, 'y', 520); P(`b${i}o`, n, 'opacity', 0); b.shape(n, { k: 'e', w }, { fill: '#D8F8F4D0', stroke: '#4FBFBA', w: 4 }); b.shape(n, { k: 'e', w: w * 0.28, x: -w * 0.18, y: -w * 0.18 }, { fill: C.white }); }
  for (const i of [1, 2, 3]) { const n = b.node(null, { x: 470, y: 250, opacity: 0, s: 0.5 }); P(`z${i}x`, n, 'x', 470); P(`z${i}y`, n, 'y', 250); P(`z${i}o`, n, 'opacity', 0); P(`z${i}s`, n, 'scaleX', 0.5); P(`z${i}t`, n, 'scaleY', 0.5); b.shape(n, 'M-20 -20 L20 -20 L-20 20 L20 20', { stroke: '#3E6BD6', w: 11 }); }
  const burst = b.node(null, { x: 320, y: 300, opacity: 0, s: 0.3 }); P('so', burst, 'opacity', 0); P('sX', burst, 'scaleX', 0.3); P('sY', burst, 'scaleY', 0.3); P('sr', burst, 'rotation', 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, d = 236 + (i % 2) * 40; b.shape(burst, i % 3 === 0 ? { k: 'star', w: 44, h: 44, n: 4, i: 0.38, c: 3, x: Math.cos(a) * d, y: Math.sin(a) * d } : { k: 'e', w: i % 3 === 1 ? 20 : 14, x: Math.cos(a) * d, y: Math.sin(a) * d }, { fill: ['#FFD42E', '#FF8A3A', '#4FBFBA'][i % 3] }); }
  for (let i = 0; i < 7; i++) { const x = 320 + (i - 3) * 62, n = b.node(null, { x, y: 520, opacity: 0, r: (i - 3) * 12 }); P(`d${i}y`, n, 'y', 520); P(`d${i}x`, n, 'x', x); P(`d${i}o`, n, 'opacity', 0); b.shape(n, 'M0 -20 C12 -4 14 4 14 10 C14 20 6 26 0 26 C-6 26 -14 20 -14 10 C-14 4 -12 -4 0 -20 Z', { fill: lin(0, -20, 0, 26, [0, '#C9F6F1'], [1, '#4FBFBA']) }); }

  /* ----- movements, 60 frames a second ----- */
  const wave = (n, mid, d, off = 0, k = 1) => Array.from({ length: 4 * k + 1 }, (_, i) => [Math.round((n / (4 * k)) * i), mid + d * Math.sin((i / 4) * 2 * Math.PI + off), 'soft']);
  const rings = (n) => ({ r1o: [[0, 0], [n * 0.08, 0.7], [n * 0.62, 0], [n, 0]].map(([f, v]) => [Math.round(f), v]), r1x: [[0, 1], [Math.round(n * 0.62), 1.62, 'out'], [n, 1.62]], r1y: [[0, 1], [Math.round(n * 0.62), 1.62, 'out'], [n, 1.62]], r2o: [[0, 0], [n * 0.38, 0], [n * 0.46, 0.55], [n * 0.98, 0], [n, 0]].map(([f, v]) => [Math.round(f), v]), r2x: [[0, 1], [Math.round(n * 0.38), 1], [n, 1.62, 'out']], r2y: [[0, 1], [Math.round(n * 0.38), 1], [n, 1.62, 'out']] });
  rig.anim('body', 'floating', 240, 'loop', { y: wave(240, 530, 7), rot: wave(240, 0, 2.4, 1.2), hr: wave(240, 0, 1.6, 2.6), wL: wave(240, 0, 3), wR: wave(240, 0, -3), ta: wave(240, 0, 5, 0.6), tu: wave(240, 0, 5, 1), fw: wave(240, 1, 0.012), ...rings(240) });
  rig.anim('body', 'listening', 120, 'loop', { y: wave(120, 528, 4), rot: 0, hr: [[0, 9], [40, 11, 'soft'], [80, 9, 'soft'], [120, 9]], hy: wave(120, -188, 2, 1), brL: 8, brR: 12, bryL: -88, bryR: -102, exL: 1.06, eyL: 1.08, exR: 1.06, eyR: 1.08, wL: 6, wR: -2, tu: wave(120, -6, 4), ta: wave(120, 4, 4), ...rings(120) });
  rig.anim('body', 'nod', 34, 'once', { y: [[0, 528], [10, 536], [34, 528]], hr: [[0, 9], [10, 4], [20, 4], [34, 9]], hy: [[0, -188], [8, -168, 'out'], [18, -192, 'inout'], [26, -178], [34, -188]], brL: 8, brR: 6, bryL: -86, bryR: -92, liL: [[0, -40], [8, -6], [18, -6], [26, -40]], liR: [[0, -40], [8, -6], [18, -6], [26, -40]], tu: [[0, 0], [10, 14], [22, -12], [34, 0]] });
  const bub = (i, d) => ({ [`b${i}y`]: [[0, 520], [d, 520], [d + 66, 330 - i * 14, 'out'], [150, 320]], [`b${i}o`]: [[0, 0], [d, 0], [d + 8, 1], [d + 54, 1], [d + 66, 0], [150, 0]] });
  rig.anim('body', 'thinking', 150, 'loop', { y: wave(150, 554, 4), rot: wave(150, -3, 1.5), sy: 0.98, hr: wave(150, -7, 2, 1), pwxL: -8, pwxR: -8, pwyL: -13, pwyR: -13, brL: 14, brR: -14, bryL: -78, bryR: -78, liL: -26, liR: -26, bx: 0.86, by: 20, jy: 22, js: 0.7, wL: 8, wR: -8, pox: wave(150, 1.03, 0.02), ta: wave(150, 0, 6, 0, 2), ...bub(1, 4), ...bub(2, 44), ...bub(3, 78) });
  const beat = [[0, 30], [5, 46], [10, 32], [16, 50], [22, 36], [28, 48], [34, 31], [40, 44], [46, 34], [52, 49], [60, 30]];
  rig.anim('body', 'asking', 60, 'loop', { jy: beat, js: beat.map(([f, v]) => [f, 0.9 + (v - 30) / 34]), by: beat.map(([f, v]) => [f, 22 - (v - 30) * 0.22]), hy: beat.map(([f, v]) => [f, -186 - (v - 30) * 0.3]), hr: [[0, -3], [30, 4, 'soft'], [60, -3, 'soft']], brL: 9, brR: 6, bryL: [[0, -86], [30, -84], [60, -86]], bryR: [[0, -100], [30, -104], [60, -100]], wL: [[0, 0], [15, 20], [30, 4], [60, 0]], wR: [[0, 0], [30, -4], [45, -22], [60, 0]], y: wave(60, 526, 3), tir: wave(60, 0, 2), ...rings(60) });
  // he turns his back and polishes a feather, and looks over once in a while
  rig.anim('body', 'patient', 300, 'loop', { fo: [[0, 0, 'hold'], [206, 1, 'hold'], [262, 0, 'hold'], [300, 0]], ba: [[0, 1, 'hold'], [206, 0, 'hold'], [262, 1, 'hold'], [300, 1]], tio: [[0, 0, 'hold'], [206, 1, 'hold'], [262, 0, 'hold'], [300, 0]], to: [[0, 0, 'hold'], [206, 1, 'hold'], [262, 0, 'hold'], [300, 0]], sx: [[0, 1], [198, 1], [206, 0.12, 'in'], [214, 1, 'out'], [254, 1], [262, 0.12, 'in'], [270, 1, 'out'], [300, 1]], feo: [[0, 1], [198, 1], [205, 0], [263, 0], [270, 1], [300, 1]], fer: [[0, 14], [20, 26], [40, 12], [60, 26], [80, 12], [100, 26], [120, 12], [140, 26], [160, 14], [300, 14]], wR: [[0, -112], [20, -98], [40, -116], [60, -98], [80, -116], [100, -98], [120, -116], [140, -98], [160, -112], [198, -112], [206, 0], [262, 0], [270, -112], [300, -112]], y: wave(300, 530, 5, 0, 2), hr: [[0, 10], [80, 14, 'soft'], [160, 10, 'soft'], [206, 0], [262, 0], [300, 10]], brL: 0, brR: 0, liL: [[0, -40], [206, -20], [262, -40]], liR: [[0, -40], [206, -20], [262, -40]], ...rings(300) });
  // two full turns in the air, a landing that wets the desk, and a quack
  const spin = [[0, 1], [22, 1]], fo = [[0, 1, 'hold']], ba = [[0, 0, 'hold']]; for (let k = 0; k < 2; k++) { const s = 22 + k * 18; spin.push([s + 5, 0.06, 'in'], [s + 9, 1, 'out'], [s + 14, 0.06, 'in'], [s + 18, 1, 'out']); fo.push([s + 5, 0, 'hold'], [s + 14, 1, 'hold']); ba.push([s + 5, 1, 'hold'], [s + 14, 0, 'hold']); }
  const drops = {}; for (let i = 0; i < 7; i++) { const x = 320 + (i - 3) * 62, h = 150 + ((i * 53) % 90); drops[`d${i}o`] = [[0, 0], [63, 0], [65, 1], [90, 1], [98, 0], [150, 0]]; drops[`d${i}y`] = [[0, 520], [64, 510], [78, 510 - h, 'out'], [98, 540, 'in'], [150, 540]]; drops[`d${i}x`] = [[0, x], [64, x], [98, x + (i - 3) * 34, 'lin'], [150, x + (i - 3) * 34]]; }
  rig.anim('body', 'proud', 150, 'once', { y: [[0, 530], [12, 568, 'inout'], [20, 570], [40, 392, 'out'], [64, 556, 'in'], [74, 512, 'out'], [90, 534], [104, 528], [150, 530]], sy: [[0, 1], [14, 0.8], [20, 0.8], [30, 1.1], [60, 1.06], [66, 0.76], [78, 1.08], [92, 0.98], [104, 1], [150, 1]], sx: [...spin, [66, 1.18], [78, 0.95], [92, 1.02], [104, 1], [150, 1]], fo, tio: fo.map((k) => [...k]), to: fo.map((k) => [...k]), ba, wL: [[0, 0], [14, -6], [30, 118, 'out'], [60, 118], [72, 70], [84, 124], [96, 76], [108, 120], [122, 80], [150, 96]], wR: [[0, 0], [14, 6], [30, -118, 'out'], [60, -118], [72, -70], [84, -124], [96, -76], [108, -120], [122, -80], [150, -96]], jy: [[0, 30], [62, 30], [72, 58, 'out'], [96, 56], [108, 40], [150, 42]], js: [[0, 1], [62, 1], [72, 1.7], [96, 1.6], [108, 1.25], [150, 1.3]], by: [[0, 22], [62, 22], [72, 12], [96, 13], [108, 20], [150, 19]], inL: [[0, 1], [62, 1], [64, 0], [150, 0]], inR: [[0, 1], [62, 1], [64, 0], [150, 0]], haL: [[0, 0], [62, 0], [64, 1], [150, 1]], haR: [[0, 0], [62, 0], [64, 1], [150, 1]], eyL: 1, eyR: 1, loL: [[0, 40], [60, 40], [64, -14], [150, -14]], loR: [[0, 40], [60, 40], [64, -14], [150, -14]], liL: [[0, -40], [60, -40], [64, 40], [150, 40]], liR: [[0, -40], [60, -40], [64, 40], [150, 40]], brL: [[0, 8], [62, 8], [70, -16], [150, -14]], brR: [[0, -8], [62, -8], [70, 16], [150, 14]], bryL: [[0, -84], [62, -84], [70, -100], [150, -96]], bryR: [[0, -84], [62, -84], [70, -100], [150, -96]], so: [[0, 0], [66, 0], [70, 1], [104, 1], [130, 0], [150, 0]], sX: [[0, 0.3], [66, 0.3], [100, 1, 'out'], [150, 1.04]], sY: [[0, 0.3], [66, 0.3], [100, 1, 'out'], [150, 1.04]], sr: [[0, 0], [66, 0], [150, 22, 'out']], pox: [[0, 1], [62, 1], [70, 1.16, 'out'], [96, 1]], poy: [[0, 1], [62, 1], [70, 0.86, 'out'], [96, 1]], ...drops });
  const zed = (i, d) => ({ [`z${i}o`]: [[0, 0], [d, 0], [d + 20, 1], [d + 90, 0.9], [d + 120, 0], [300, 0]], [`z${i}x`]: [[0, 548], [d, 548], [d + 60, 590, 'soft'], [d + 120, 560 + i * 8, 'soft'], [300, 570]], [`z${i}y`]: [[0, 220], [d, 220], [d + 120, 50, 'lin'], [300, 50]], [`z${i}s`]: [[0, 0.35], [d, 0.35], [d + 120, 1.05, 'lin'], [300, 1.05]], [`z${i}t`]: [[0, 0.35], [d, 0.35], [d + 120, 1.05, 'lin'], [300, 1.05]] });
  rig.anim('body', 'asleep', 300, 'loop', { y: wave(300, 540, 7), sy: [[0, 1], [70, 1.035, 'soft'], [150, 1, 'soft'], [220, 1.035, 'soft'], [300, 1, 'soft']], hr: [[0, 13], [70, 11, 'soft'], [150, 14, 'soft'], [220, 11, 'soft'], [300, 13, 'soft']], hy: -178, inL: 0, inR: 0, shL: 1, shR: 1, brL: 4, brR: -4, bryL: -72, bryR: -72, jy: wave(300, 33, 4, 0, 2), by: 24, wL: 4, wR: -4, ...zed(1, 0), ...zed(2, 80), ...zed(3, 160), ...rings(300) });

  const blk = (f) => [[f, -40, 'in'], [f + 6, 42, 'out'], [f + 15, -40, 'hold']];
  rig.anim('blink', 'blink', 420, 'loop', Object.fromEntries(['blL', 'blR'].map((n) => [n, [[0, -40, 'hold'], ...blk(110), ...blk(300), ...blk(322), [420, -40]]]))); rig.anim('blink', 'open', 1, 'once', {});
  rig.anim('lx', 'left', 1, 'once', { cx: -14, fx: -34, le: -6, tx: 14, shx: 10, pxL: -9, pxR: -9 }); rig.anim('lx', 'right', 1, 'once', { cx: 14, fx: 34, le: 6, tx: -14, shx: -10, pxL: 9, pxR: 9 }); rig.anim('ly', 'up', 1, 'once', { fy: -22, pyL: -9, pyR: -9 }); rig.anim('ly', 'down', 1, 'once', { fy: 22, pyL: 10, pyR: 10 });
  rig.anim('cap', 'cap off', 1, 'once', {}); rig.anim('cap', 'cap on', 26, 'once', { co: [[0, 0], [8, 1], [26, 1]], cy: [[0, -290], [16, -164, 'in'], [20, -176, 'out'], [26, -170]], cr: [[0, -24], [16, -4, 'in'], [21, 2], [26, -3]] });

  const rest = ['state', '=', 0], quiet = [rest, ['typing', '=', 0]], when = { floating: [[...quiet, ['idleSeconds', '<', 20]], [...quiet, ['idleSeconds', '<', 120], ['hour', '<', 23]]], listening: [[rest, ['typing', '=', 1]]], nod: [[rest, ['typing', '=', 2]]], thinking: [[['state', '=', 1]]], asking: [[['state', '=', 2]]], proud: [[['state', '=', 3]]], patient: [[...quiet, ['idleSeconds', '>=', 120], ['hour', '<', 23]]], asleep: [[...quiet, ['idleSeconds', '>=', 20], ['hour', '>=', 23]]] };
  const machine = (map, ms) => { const ids = Object.keys(map); return { states: ids.map((id) => ({ id, anim: map[id] })), links: ids.flatMap((f) => ids.filter((t) => t !== f).flatMap((t) => when[t].map((w) => ({ from: f, to: t, ms: typeof ms === 'function' ? ms(f, t) : ms, when: w })))) }; };
  const same = Object.fromEntries(Object.keys(when).map((k) => [k, k]));
  b.machine('Morris', {}, [
    { name: 'body', ...machine(same, (f, t) => (t === 'proud' ? 60 : t === 'asking' || f === 'asking' ? 110 : t === 'nod' || f === 'nod' ? 90 : 320)) },
    { name: 'blink', ...machine(Object.fromEntries(Object.keys(when).map((k) => [k, ['asleep', 'proud', 'nod'].includes(k) ? 'open' : 'blink'])), 0) },
    { name: 'cap', states: [{ id: 'off', anim: 'cap off' }, { id: 'on', anim: 'cap on' }], links: [{ from: 'off', to: 'on', ms: 0, when: [['hour', '>=', 23]] }, { from: 'on', to: 'off', ms: 200, when: [['hour', '<', 23]] }] },
    { name: 'look x', states: [{ id: 'x', blend: 'lookX', mix: [['left', 0], ['right', 100]] }] },
    { name: 'look y', states: [{ id: 'y', blend: 'lookY', mix: [['up', 0], ['down', 100]] }] },
  ]);
  return b;
}
