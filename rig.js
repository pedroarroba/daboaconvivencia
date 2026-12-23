// Personagens em traço (cão, tutor, guia, cenário), adaptados do kit dos reels.
const Rig = (() => {
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const M = { TAU }, E = { inOutSine: (t) => 0.5 - Math.cos(Math.PI * t) / 2 };
const hash01 = (i, seed = 1) => { const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return x - Math.floor(x); };
// Monoline line-art kit: paper, camera, splines, limbs, a parametric dog and tutor, leash, props.
// World units: dog shoulder height = 1. Screen width of lines is constant (LW px) at any zoom.


let W = 1000, INK = '#193D32', PAPER = '#F7F3E9', FAR = PAPER;
const ACC = '#E97845', SAGE = '#A8BCA3';
let LW = 3;
function setup(o) { W = o.w; LW = o.lw; CAM.boil = o.boil || 0; }
function colors(o) { INK = o.ink; PAPER = o.fill; FAR = o.far || o.fill; }

// ---------------------------------------------------------------- camera
// cam = { x, y, s (px per unit), rot }, world y up; screen centre at (W/2, cy)
const CAM = { x: 0, y: 1.2, s: 300, rot: 0, cy: 0, boil: 0 };
function setCam(c) { Object.assign(CAM, { rot: 0, cy: 0 }, c); }
function toS(p) {
  let dx = p[0] - CAM.x, dy = p[1] - CAM.y;
  if (CAM.rot) { const c = Math.cos(CAM.rot), s = Math.sin(CAM.rot); [dx, dy] = [dx * c - dy * s, dx * s + dy * c]; }
  return [W / 2 + dx * CAM.s, CAM.cy - dy * CAM.s];
}

// ---------------------------------------------------------------- geometry helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const ang = (a) => Math.atan2(a[1], a[0]);
// local frame: origin o, angle a, flip f (±1 mirrors x), scale k
const frame = (o, a = 0, f = 1, k = 1) => (p) => add(o, rot([p[0] * f * k, p[1] * k], a * f));

// Catmull-Rom sampled polyline
function cr(pts, closed = false, seg = 7) {
  const n = pts.length, out = [];
  if (n < 2) return pts.slice();
  const P = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
function plen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
// resample polyline to n points (for morphs)
function resample(pts, n) {
  const L = plen(pts), out = []; let acc = 0, j = 1;
  for (let i = 0; i < n; i++) {
    const target = (L * i) / (n - 1);
    while (j < pts.length - 1 && acc + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]) < target) { acc += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); j++; }
    const a = pts[j - 1], b = pts[j], seg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out.push(lerp2(a, b, clamp((target - acc) / seg)));
  }
  return out;
}
const morph = (A, B, t, n = 80) => { const a = resample(A, n), b = resample(B, n); return a.map((p, i) => lerp2(p, b[i], t)); };

// 2-bone IK: from a to target with lengths l1 l2; bend = +1/-1 picks side
function ik(a, target, l1, l2, bend = 1) {
  const d = sub(target, a); let D = len(d);
  D = clamp(D, Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
  const base = ang(d), c = (l1 * l1 + D * D - l2 * l2) / (2 * l1 * D);
  const th = Math.acos(clamp(c, -1, 1));
  const k = add(a, rot([l1, 0], base + bend * th));
  const end = add(a, mul([Math.cos(base), Math.sin(base)], D));
  return [k, end];
}

// limb outline around a spine with widths (world units): open at the top (no top cap)
function limbOutline(spine, widths, { seg = 5, cap = true } = {}) {
  const c = cr(spine, false, seg), n = c.length;
  const wAt = (i) => { const f = (i / (n - 1)) * (widths.length - 1), k = Math.min(widths.length - 2, Math.floor(f)); return lerp(widths[k], widths[k + 1], f - k); };
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], t = sub(b, a), l = len(t) || 1, nn = [-t[1] / l, t[0] / l], w = wAt(i) / 2;
    L.push(add(c[i], mul(nn, w))); R.push(add(c[i], mul(nn, -w)));
  }
  const out = L.slice();
  if (cap) { // round cap at the end
    const e = c[n - 1], t = sub(c[n - 1], c[n - 2]), a0 = ang(t) + Math.PI / 2, w = wAt(n - 1) / 2;
    for (let k = 1; k < 8; k++) out.push(add(e, mul([Math.cos(a0 - (k / 8) * Math.PI), Math.sin(a0 - (k / 8) * Math.PI)], w)));
  }
  for (let i = n - 1; i >= 0; i--) out.push(R[i]);
  return out;
}

// ---------------------------------------------------------------- drawing
// A stroke item: { pts (world), closed, fill (colour|null), col, w, draw (0..1), alpha, dot }
let FRAME_SEED = 0;
function setBoil(t, amp = 1.3) { FRAME_SEED = Math.floor(t * 12); CAM.boil = amp; }
function boil(p, i, id) {
  if (!CAM.boil) return p;
  const s = FRAME_SEED * 131 + id * 17;
  return [p[0] + (hash01(i * 7 + 1, s) - 0.5) * 2 * CAM.boil, p[1] + (hash01(i * 7 + 3, s) - 0.5) * 2 * CAM.boil];
}
let ID = 0;
function stroke(ctx, pts, { closed = false, fill = null, col = INK, w = LW, draw = 1, alpha = 1, screen = false, id = null, dash = null } = {}) {
  if (draw <= 0 || alpha <= 0 || pts.length < 2) return;
  const sid = id ?? (ID++ % 997);
  const sp = pts.map((p, i) => boil(screen ? p : toS(p), i, sid));
  ctx.save(); ctx.globalAlpha *= alpha;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sp[0][0], sp[0][1]);
  for (let i = 1; i < sp.length; i++) ctx.lineTo(sp[i][0], sp[i][1]);
  if (closed) ctx.closePath();
  if (fill) { ctx.save(); ctx.globalAlpha *= clamp(draw * 1.4 - 0.2); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
  if (w > 0) {
    ctx.strokeStyle = col; ctx.lineWidth = w;
    if (draw < 1 || dash) {
      let L = 0; for (let i = 1; i < sp.length; i++) L += Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1]);
      if (closed) L += Math.hypot(sp[0][0] - sp.at(-1)[0], sp[0][1] - sp.at(-1)[1]);
      ctx.setLineDash(dash || [L * draw, L + 10]);
    }
    ctx.stroke();
  }
  ctx.restore();
  ID++;
}
function dot(ctx, p, r, { col = INK, alpha = 1, screen = false } = {}) {
  const s = screen ? p : toS(p); ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(s[0], s[1], r, 0, M.TAU); ctx.fill(); ctx.restore();
}
function ellipse(ctx, c, rx, ry, a, { col = INK, fill = null, alpha = 1, w = LW } = {}) {
  const pts = []; for (let k = 0; k < 24; k++) { const t = (k / 24) * M.TAU; pts.push(add(c, rot([Math.cos(t) * rx, Math.sin(t) * ry], a))); }
  stroke(ctx, pts, { closed: true, col, fill, alpha, w });
}

// flat sage shape behind something (offset print look)
function blob(ctx, pts, { off = [0.06, -0.05], col = SAGE, alpha = 0.55 } = {}) {
  stroke(ctx, pts.map((p) => add(p, off)), { closed: true, fill: col, w: 0, alpha });
}

// ---------------------------------------------------------------- the dog
// side view, facing f (+1 right). o = { x, y (ground), f, k (scale), sit, down, walk (0..1 amount), phase, lean,
//   headA (rad, + = look up), headX, earUp, wag, wagA, mouth, blink, tailUp, jump, draw, alpha, lunge }
const DP = {
  stand: { hip: [-0.55, 0.95], sh: [0.42, 1.0], neck: [0.6, 1.26], head: [0.76, 1.42], tail: [-0.74, 1.05], tailA: 0.75,
    fn: [[0.42, 0.78], [0.4, 0.45], [0.43, 0.12], [0.53, 0.0]], ff: [[0.34, 0.78], [0.3, 0.45], [0.33, 0.12], [0.43, 0.0]],
    hn: [[-0.5, 0.8], [-0.36, 0.46], [-0.6, 0.2], [-0.52, 0.0]], hf: [[-0.58, 0.8], [-0.46, 0.46], [-0.7, 0.2], [-0.62, 0.0]] },
  sit: { hip: [-0.34, 0.36], sh: [0.18, 1.05], neck: [0.3, 1.3], head: [0.42, 1.52], tail: [-0.55, 0.14], tailA: -2.9,
    fn: [[0.2, 0.82], [0.22, 0.46], [0.25, 0.12], [0.36, 0.0]], ff: [[0.12, 0.82], [0.12, 0.46], [0.14, 0.12], [0.25, 0.0]],
    hn: [[-0.3, 0.4], [-0.02, 0.26], [-0.34, 0.07], [-0.02, 0.03]], hf: [[-0.38, 0.4], [-0.1, 0.26], [-0.42, 0.07], [-0.12, 0.03]] },
  down: { hip: [-0.5, 0.36], sh: [0.34, 0.46], neck: [0.5, 0.7], head: [0.64, 0.9], tail: [-0.78, 0.2], tailA: -3.0,
    fn: [[0.36, 0.34], [0.3, 0.07], [0.6, 0.05], [0.82, 0.0]], ff: [[0.28, 0.34], [0.22, 0.07], [0.5, 0.05], [0.72, 0.0]],
    hn: [[-0.44, 0.34], [-0.12, 0.16], [-0.58, 0.06], [-0.22, 0.0]], hf: [[-0.52, 0.34], [-0.22, 0.16], [-0.66, 0.06], [-0.32, 0.0]] },
};
const blendPose = (o) => {
  const sit = clamp(o.sit || 0), down = clamp(o.down || 0);
  const mixP = (a, b, t) => Array.isArray(a[0]) ? a.map((p, i) => lerp2(p, b[i], t)) : (typeof a === 'number' ? lerp(a, b, t) : lerp2(a, b, t));
  const out = {};
  for (const k of Object.keys(DP.stand)) { let v = mixP(DP.stand[k], DP.sit[k], E.inOutSine(sit)); v = mixP(v, DP.down[k], E.inOutSine(down)); out[k] = v; }
  return out;
};
function dog(ctx, o = {}) {
  const f = o.f ?? 1, k = o.k ?? 1, X = o.x ?? 0, Y = (o.y ?? 0) + (o.jump || 0);
  const P = blendPose(o);
  const walk = o.walk || 0, ph = o.phase || 0, lean = o.lean || 0;
  const T = frame([X, Y], (o.tilt || 0), f, k);     // body → world
  const draw = o.draw ?? 1, alpha = o.alpha ?? 1, st = { draw, alpha };
  // body bob + lean
  const bob = walk * 0.03 * Math.sin(ph * 2);
  const leanV = [lean * 0.12, 0];
  const hip = add(P.hip, [0, bob]), sh = add(add(P.sh, [0, bob]), leanV);
  // legs: swing around their top joint
  const leg = (pts, off, front) => {
    const s = walk * Math.sin(ph + off) * (front ? 0.42 : 0.38), lift = walk * Math.max(0, Math.cos(ph + off)) * 0.1;
    const top = add(pts[0], [front ? leanV[0] : 0, bob]);
    return pts.map((p, i) => i === 0 ? top : add(top, add(rot(sub(p, pts[0]), s), [0, i > 1 ? lift * (i / 3) : 0])));
  };
  const fn = leg(P.fn, 0, true), ff = leg(P.ff, Math.PI, true), hn = leg(P.hn, Math.PI, false), hf = leg(P.hf, 0, false);
  const W_ = [0.2, 0.15, 0.12, 0.13], WH = [0.34, 0.17, 0.12, 0.13];
  const limbS = (pts, ws, fill = PAPER) => {   // split only at sharp joints (avoids self-crossing outlines), bottom run first
    const runs = []; let cur = [0];
    for (let i = 1; i < pts.length - 1; i++) {
      const a1 = ang(sub(pts[i], pts[i - 1])), a2 = ang(sub(pts[i + 1], pts[i]));
      let d = Math.abs(a2 - a1); if (d > Math.PI) d = M.TAU - d;
      cur.push(i); if (d > 1.15) { runs.push(cur); cur = [i]; }
    }
    cur.push(pts.length - 1); runs.push(cur);
    for (let r = runs.length - 1; r >= 0; r--) stroke(ctx, limbOutline(runs[r].map((i) => T(pts[i])), runs[r].map((i) => ws[i] * k)), { fill, ...st });
  };
  // far legs (slightly behind)
  limbS(ff, W_, FAR); limbS(hf, WH, FAR);
  // tail
  const wag = (o.wag || 0) * Math.sin((o.wagT ?? 0) * (o.wagSpeed || 14)) * 0.5;
  const ta = P.tailA + wag + (o.tailUp || 0);
  const tb = P.tail, tpts = [tb, add(tb, rot([0.22, 0], ta * 0.85)), add(add(tb, rot([0.22, 0], ta * 0.85)), rot([0.22, 0], ta)), add(add(add(tb, rot([0.22, 0], ta * 0.85)), rot([0.22, 0], ta)), rot([0.2, 0], ta * 1.12 + 0.2))];
  stroke(ctx, limbOutline(tpts.map(T), [0.09, 0.07, 0.05, 0.02].map((w) => w * k)), { fill: PAPER, ...st });
  // far ear (the half-raised one), peeks above the skull
  const hA = (o.headA || 0) + (o.headTilt || 0), HD = frame(T(add(P.head, [lean * 0.1, bob])), (o.tilt || 0) + hA * 1, f, k * 1.3);
  const earUp = o.earUp ?? 0.6;
  stroke(ctx, cr([[-0.08, 0.13], [-0.07, 0.25 + 0.05 * earUp], [-0.03, 0.32 + 0.06 * earUp], [0.04, 0.28 + 0.05 * earUp], [0.02, 0.24 + 0.03 * earUp], [0.03, 0.14]], true, 5).map(HD), { closed: true, fill: PAPER, ...st });
  // torso + neck as one closed outline
  const ax = sub(sh, hip), L = len(ax), a = ang(ax), BF = frame(hip, a, 1, 1), d = 0.56;
  const nb = add(P.neck, [lean * 0.08, bob]), hd = add(P.head, [lean * 0.1, bob]);
  const back = [BF([-0.14 * L, 0.36 * d]), BF([0.28 * L, 0.42 * d]), BF([0.72 * L, 0.38 * d]), BF([0.98 * L, 0.5 * d])];
  const neckBack = add(lerp2(nb, hd, 0.35), rot([-0.15, 0.06], (o.headA || 0) * 0.5));
  const throat = add(lerp2(nb, hd, 0.25), rot([0.14, -0.12], (o.headA || 0) * 0.5));
  const front = [BF([1.14 * L, -0.15 * d]), BF([1.0 * L, -0.48 * d]), BF([0.6 * L, -0.44 * d]), BF([0.22 * L, -0.34 * d]), BF([-0.12 * L, -0.28 * d]), BF([-0.26 * L, 0.02 * d])];
  const torso = cr([...back, neckBack, add(hd, [-0.05, -0.05]), throat, ...front], true, 6);
  stroke(ctx, torso.map(T), { closed: true, fill: PAPER, ...st });
  // near legs over the torso
  limbS(hn, WH); limbS(fn, W_);
  // collar: a band across the neck, close to the head
  const c1 = lerp2(nb, hd, 0.5), nd = sub(hd, nb), nl = len(nd), un = mul(nd, 1 / nl), pn = [-un[1], un[0]];
  const cw = 0.21;
  for (const off of [0, 0.065]) stroke(ctx, cr([add(add(c1, mul(un, off - 0.02)), mul(pn, cw)), add(add(c1, mul(un, off - 0.06)), mul(pn, 0)), add(add(c1, mul(un, off - 0.02)), mul(pn, -cw))]).map(T), { ...st });
  const cA = ang(nd);
  const ringP = T(add(add(c1, mul(pn, -cw * 0.85)), mul(un, -0.02)));
  // head
  const m = o.mouth || 0;
  const head = cr([[-0.17, 0.02], [-0.12, 0.16], [0.0, 0.21], [0.12, 0.16], [0.18, 0.095], [0.29, 0.075], [0.345, 0.03], [0.34, -0.05], [0.29, -0.1 - m * 0.04], [0.14, -0.125 - m * 0.03], [0.0, -0.15], [-0.12, -0.1]], true, 6);
  stroke(ctx, head.map(HD), { closed: true, fill: PAPER, ...st });
  // nose, eye, mouth
  const nose = [];
  for (let q = 0; q < 12; q++) { const t = (q / 12) * M.TAU; nose.push(HD([0.33 + Math.cos(t) * 0.036, 0.035 + Math.sin(t) * 0.028])); }
  if (draw > 0.6) stroke(ctx, nose, { closed: true, fill: INK, alpha });
  const bl = clamp(o.blink || 0);
  if (draw > 0.7) {
    if (bl > 0.5) stroke(ctx, [HD([0.055, 0.09]), HD([0.105, 0.085])], st);
    else { const e = toS(HD([0.08, 0.095])); dot(ctx, e, 6.5 * Math.min(1.5, CAM.s * k / 300), { alpha, screen: true }); }
  }
  stroke(ctx, cr([[0.335, -0.045], [0.27, -0.075 - m * 0.05], [0.18, -0.065 - m * 0.02]]).map(HD), st);
  if (m > 0.35) stroke(ctx, cr([[0.25, -0.09 - m * 0.04], [0.235, -0.19 - m * 0.06], [0.18, -0.185 - m * 0.05], [0.175, -0.09]], false).map(HD), { fill: PAPER, ...st });
  // near (floppy) ear
  const ef = o.earFlap || 0;
  const ear = cr([[-0.02, 0.16], [-0.12, 0.13], [-0.18 - ef * 0.04, -0.04 + ef * 0.06], [-0.12, -0.15 + ef * 0.08], [-0.04, -0.06], [0.03, 0.1]], true, 5);
  stroke(ctx, ear.map(HD), { closed: true, fill: PAPER, ...st });
  return { ring: toS(ringP), ringW: ringP, nose: toS(HD([0.34, 0.03])), noseW: HD([0.34, 0.03]), head: toS(HD([0.1, 0.05])), headW: HD([0.1, 0.05]), hip: toS(T(hip)), chest: toS(T(sh)), paw: toS(T(fn[3])), mouth: toS(HD([0.3, -0.06])), mouthW: HD([0.32, -0.08]) };
}

// ---------------------------------------------------------------- the tutor
// o = { x, y, f, k, pelvis (height), lean, walk, phase, crouch (0..1 kneel), handL/handR: target (body-local) or null,
//   handTypeL/R: 'pocket'|'open'|'treat'|'fist', headA, draw, alpha }
// body units: height ≈ 3.4
function tutor(ctx, o = {}) {
  const f = o.f ?? 1, k = o.k ?? 1, X = o.x ?? 0, Y = o.y ?? 0, draw = o.draw ?? 1, alpha = o.alpha ?? 1, st = { draw, alpha };
  const cr_ = clamp(o.crouch || 0), walk = o.walk || 0, ph = o.phase || 0;
  const T = frame([X, Y], 0, f, k);
  const pelvisH = lerp(1.68, 0.98, E.inOutSine(cr_)) + walk * 0.04 * Math.cos(ph * 2);
  const pel = [lerp(0, -0.12, cr_), pelvisH];
  const lean = (o.lean || 0) + cr_ * 0.08;
  const shoulder = add(pel, rot([0, 1.12], -lean));
  const neck = add(shoulder, rot([0.02, 0.16], -lean));
  // legs via IK to feet
  const step = (off) => { const s = Math.sin(ph + off) * walk; return [0.4 * s, Math.max(0, Math.cos(ph + off)) * walk * 0.14]; };
  let footN = add([0.12, 0.0], step(0)), footF = add([-0.08, 0.0], step(Math.PI));
  if (cr_ > 0) { footN = lerp2(footN, [0.62, 0.0], cr_); footF = lerp2(footF, [-0.62, 0.02], cr_); }
  const kneeFlip = 1;
  const [kN] = ik(pel, footN, 0.86, 0.84, kneeFlip), [kF] = ik(add(pel, [-0.04, 0]), footF, 0.86, 0.84, kneeFlip);
  // kneeling far leg: knee on the ground
  const kF2 = cr_ > 0.01 ? lerp2(kF, [-0.1, 0.06], cr_) : kF, footF2 = cr_ > 0.01 ? lerp2(footF, [-0.78, 0.04], cr_) : footF;
  const legW = [0.32, 0.29, 0.25];
  const shoe = (ft, kn) => { const dir = Math.sign(ft[0] - kn[0] + 0.3) || 1; return cr([add(ft, [-0.14, 0.13]), add(ft, [0.2, 0.1]), add(ft, [0.27, 0.04]), add(ft, [0.25, 0.0]), add(ft, [-0.16, 0.0]), add(ft, [-0.17, 0.06])], true, 4); };
  // far arm, far leg first
  const armIK = (sh, target, bendSide) => { const [el, hand] = ik(sh, target, 0.62, 0.58, bendSide); return [sh, el, hand]; };
  const hDef = (side) => {
    const ty = side === 'L' ? o.handTypeL : o.handTypeR, tgt = side === 'L' ? o.handL : o.handR;
    if (ty === 'pocket' || !tgt) return { pocket: true, target: add(pel, [side === 'L' ? 0.1 : -0.05, -0.12]) };
    return { pocket: false, target: tgt, type: ty || 'open' };
  };
  const HF = hDef('L'), HN = hDef('R');
  // hand targets are body-local
  const shF = add(shoulder, [-0.05, -0.05]), shN = add(shoulder, [0.02, -0.08]);
  const armF = armIK(shF, HF.target, HF.pocket ? 1 : -1), armN = armIK(shN, HN.target, HN.pocket ? 1 : -1);
  const drawArm = (arm, def) => {
    stroke(ctx, limbOutline(arm.map(T), [0.2, 0.17, 0.14].map((w) => w * k), { cap: def.pocket }), { fill: PAPER, ...st });
    if (!def.pocket) {
      const hand = arm[2], dir = ang(sub(arm[2], arm[1]));
      const pts = def.type === 'fist' ? [[-0.02, 0.07], [0.08, 0.08], [0.13, 0.02], [0.1, -0.06], [0.0, -0.07]] : [[-0.02, 0.07], [0.1, 0.08], [0.2, 0.05], [0.23, 0.0], [0.19, -0.04], [0.1, -0.07], [-0.02, -0.06]];
      stroke(ctx, cr(pts, true, 4).map((p) => T(add(hand, rot(p, dir)))), { closed: true, fill: PAPER, ...st });
    }
    return T(arm[2]);
  };
  const handFw = drawArm(armF, HF);
  stroke(ctx, limbOutline([add(pel, [-0.06, 0.05]), kF2, footF2].map(T), legW.map((w) => w * k)), { fill: PAPER, ...st });
  stroke(ctx, shoe(footF2, kF2).map(T), { closed: true, fill: PAPER, ...st });
  stroke(ctx, limbOutline([add(pel, [0.04, 0.05]), kN, footN].map(T), legW.map((w) => w * k)), { fill: PAPER, ...st });
  // rolled cuffs
  const cuff = (kn, ft) => { const d = sub(ft, kn), u = mul(d, 1 / len(d)), n = [-u[1], u[0]], c = add(ft, mul(u, -0.2)); stroke(ctx, [add(c, mul(n, 0.135)), add(c, mul(n, -0.135))].map(T), st); };
  cuff(kF2, footF2); cuff(kN, footN);
  stroke(ctx, shoe(footN, kN).map(T), { closed: true, fill: PAPER, ...st });
  // torso: sweater
  const TF = frame(pel, -lean, 1, 1);
  const torso = cr([TF([-0.26, -0.02]), TF([-0.3, 0.5]), TF([-0.24, 1.02]), TF([-0.06, 1.16]), TF([0.14, 1.14]), TF([0.24, 0.96]), TF([0.25, 0.5]), TF([0.22, -0.02]), TF([0, -0.06])], true, 6);
  stroke(ctx, torso.map(T), { closed: true, fill: PAPER, ...st });
  stroke(ctx, cr([TF([-0.25, 0.04]), TF([0, 0.0]), TF([0.22, 0.04])]).map(T), st);   // hem
  stroke(ctx, cr([TF([-0.02, 1.13]), TF([0.06, 1.07]), TF([0.14, 1.12])]).map(T), st); // crew neck
  // neck
  stroke(ctx, limbOutline([add(shoulder, [0.02, -0.02]), add(neck, rot([0.02, 0.14], -lean + (o.headA || 0)))].map(T), [0.15, 0.14].map((w) => w * k), { cap: false }), { fill: PAPER, ...st });
  // head (profile)
  const hA = o.headA || 0;
  const HDf = frame(T(neck), (-lean + hA) * f, f, k);
  const face = cr([[-0.02, -0.02], [-0.2, 0.08], [-0.24, 0.3], [-0.14, 0.5], [0.08, 0.54], [0.22, 0.42], [0.26, 0.3], [0.3, 0.24], [0.25, 0.2], [0.26, 0.14], [0.24, 0.1], [0.22, 0.04], [0.12, -0.0], [0.08, -0.04]], true, 5);
  stroke(ctx, face.map(HDf), { closed: true, fill: PAPER, ...st });
  const hair = cr([[-0.26, 0.24], [-0.27, 0.42], [-0.17, 0.57], [0.02, 0.62], [0.2, 0.58], [0.3, 0.46], [0.24, 0.44], [0.2, 0.5], [0.1, 0.44], [0.0, 0.47], [-0.1, 0.38], [-0.16, 0.3]], true, 5);
  stroke(ctx, hair.map(HDf), { closed: true, fill: PAPER, ...st });
  stroke(ctx, cr([[-0.02, 0.58], [0.08, 0.52], [0.12, 0.47]]).map(HDf), st);
  stroke(ctx, cr([[-0.14, 0.52], [-0.08, 0.45], [-0.08, 0.4]]).map(HDf), st);
  stroke(ctx, cr([[-0.07, 0.28], [-0.12, 0.24], [-0.1, 0.16], [-0.05, 0.15]]).map(HDf), st); // ear
  if (draw > 0.7) stroke(ctx, [[0.15, 0.3], [0.2, 0.29]].map(HDf), st); // eye (calm lid line)
  stroke(ctx, [[0.2, 0.13], [0.15, 0.12]].map(HDf), st); // mouth
  drawArm(armN, HN);
  if (HN.pocket) { const pc = add(pel, [0.12, -0.06]); stroke(ctx, cr([add(pc, [-0.1, 0.12]), add(pc, [0.02, 0.0]), add(pc, [0.12, -0.12])]).map(T), st); }
  return { handN: T(armN[2]), handF: handFw, head: T(neck), pelvis: T(pel) };
}

// ---------------------------------------------------------------- leash (accent)
// from a to b (world); slack 0 = taut line, 1 = deep J
function leash(ctx, a, b, slack, { draw = 1, col = ACC, w = LW + 1.2, alpha = 1 } = {}) {
  const d = len(sub(b, a)), mid = lerp2(a, b, 0.5), sag = slack * Math.max(0.35, d * 0.45);
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; const p = lerp2(a, b, t); const j = Math.pow(t, 0.75); pts.push(add(p, [0, -sag * 4 * j * (1 - j) * (1 + 0.4 * (t - 0.5))])); }
  void mid;
  stroke(ctx, pts, { col, w, draw, alpha });
  return pts;
}
// J-hook shape for morph targets
function jShape(c, s) { return cr([[0.0, 1.0], [0.0, 0.2], [-0.05, -0.25], [-0.3, -0.42], [-0.55, -0.3], [-0.6, -0.05]].map((p) => add(c, mul(p, s)))); }

// ---------------------------------------------------------------- props (world, line)
function ground(ctx, x0, x1, y = 0, o = {}) { stroke(ctx, [[x0, y], [x1, y]], o); }
function tree(ctx, x, y, s = 1, o = {}) {
  stroke(ctx, cr([[x - 0.12 * s, y], [x - 0.08 * s, y + 1.6 * s], [x - 0.25 * s, y + 2.2 * s]]), o);
  stroke(ctx, cr([[x + 0.12 * s, y], [x + 0.08 * s, y + 1.5 * s], [x + 0.32 * s, y + 2.1 * s]]), o);
  const cn = []; for (let k = 0; k < 14; k++) { const t = (k / 14) * M.TAU, r = (1 + 0.12 * Math.sin(t * 5)) * s; cn.push([x + Math.cos(t) * 1.0 * r, y + 2.85 * s + Math.sin(t) * 0.85 * r]); }
  blob(ctx, cr(cn, true), { off: [0.12 * s, -0.1 * s] });
  stroke(ctx, cr(cn, true, 5), { closed: true, ...o });
}
function lamppost(ctx, x, y, s = 1, o = {}) {
  stroke(ctx, [[x, y], [x, y + 3.6 * s]], o);
  stroke(ctx, cr([[x, y + 3.6 * s], [x + 0.15 * s, y + 3.9 * s], [x + 0.55 * s, y + 3.85 * s]]), o);
  stroke(ctx, cr([[x + 0.38 * s, y + 3.85 * s], [x + 0.42 * s, y + 3.62 * s], [x + 0.68 * s, y + 3.62 * s], [x + 0.72 * s, y + 3.85 * s]], true), { closed: true, fill: PAPER, ...o });
  stroke(ctx, [[x - 0.15 * s, y], [x + 0.15 * s, y]], o);
}
function pigeon(ctx, x, y, s = 1, { flap = 0, ...o } = {}) {
  const P = (p) => [x + p[0] * s, y + p[1] * s];
  stroke(ctx, cr([[-0.3, 0.12], [-0.1, 0.05], [0.12, 0.08], [0.2, 0.22], [0.28, 0.26], [0.32, 0.22], [0.26, 0.15], [0.22, 0.04], [0.06, -0.06], [-0.2, -0.02]], true, 4).map(P), { closed: true, fill: PAPER, ...o });
  stroke(ctx, cr([[-0.12, 0.08], [0.02 - flap * 0.1, 0.14 + flap * 0.35], [0.12, 0.06]]).map(P), o);
  stroke(ctx, [[0.0, -0.04], [0.0, -0.14]].map(P), o); stroke(ctx, [[0.06, -0.04], [0.08, -0.14]].map(P), o);
  dot(ctx, P([0.27, 0.22]), 3.5, o);
}
function grassTuft(ctx, x, y, s = 1, o = {}) {
  for (const [a, h] of [[-0.5, 0.35], [-0.15, 0.5], [0.15, 0.42], [0.45, 0.3]]) stroke(ctx, cr([[x + a * 0.2 * s, y], [x + a * 0.3 * s, y + h * 0.6 * s], [x + a * 0.55 * s, y + h * s]]), o);
}
// Portuguese wave mosaic strip along the ground
function waves(ctx, x0, x1, y, s = 1, o = {}) {
  for (let row = 0; row < (o.rows ?? 4); row++) {
    const pts = []; for (let x = x0; x <= x1; x += 0.08) pts.push([x, y - 0.18 * s - row * 0.32 * s + Math.sin(x * 2.6 / s + row * 1.4) * 0.08 * s]);
    stroke(ctx, pts, { ...o, alpha: (o.alpha ?? 1) * 0.8 });
  }
}
function windowFrame(ctx, x, y, w, h, o = {}) {
  stroke(ctx, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { closed: true, ...o });
  stroke(ctx, [[x + w / 2, y], [x + w / 2, y + h]], o); stroke(ctx, [[x, y + h / 2], [x + w, y + h / 2]], o);
  stroke(ctx, [[x - 0.12, y - 0.04], [x + w + 0.12, y - 0.04]], o);
}
function plant(ctx, x, y, s = 1, o = {}) {
  const pot = cr([[x - 0.3 * s, y + 0.6 * s], [x + 0.3 * s, y + 0.6 * s], [x + 0.22 * s, y], [x - 0.22 * s, y]], true, 2);
  blob(ctx, pot, { off: [0.05, -0.04] });
  stroke(ctx, pot, { closed: true, fill: PAPER, ...o });
  for (const a of [-0.9, -0.4, 0.1, 0.6, 1.0]) {
    const tip = [x + Math.sin(a) * 0.9 * s, y + 0.6 * s + Math.cos(a) * 1.0 * s];
    const mid = [x + Math.sin(a) * 0.45 * s, y + 0.6 * s + Math.cos(a) * 0.55 * s];
    const n = rot([0.13 * s, 0], a);
    stroke(ctx, cr([[x, y + 0.6 * s], add(mid, n), tip, sub(mid, n), [x, y + 0.6 * s]], true, 4), { closed: true, fill: PAPER, ...o });
  }
}
function sofa(ctx, x, y, s = 1, o = {}) {
  const P = (p) => [x + p[0] * s, y + p[1] * s];
  const back = cr([[-1.6, 0.4], [-1.6, 1.5], [-1.4, 1.65], [1.4, 1.65], [1.6, 1.5], [1.6, 0.4]], false, 3).map(P);
  stroke(ctx, back, o);
  stroke(ctx, [[-1.8, 0.0], [-1.8, 1.0], [-1.45, 1.05], [-1.45, 0.4], [1.45, 0.4], [1.45, 1.05], [1.8, 1.0], [1.8, 0.0]].map(P), o);
  stroke(ctx, [[-1.45, 0.75], [1.45, 0.75]].map(P), o); stroke(ctx, [[0, 0.4], [0, 0.75]].map(P), o);
  stroke(ctx, [[-1.6, 0.0], [-1.6, -0.12]].map(P), o); stroke(ctx, [[1.6, 0.0], [1.6, -0.12]].map(P), o);
}
function rug(ctx, x, y, w, o = {}) {
  const pts = [[x - w / 2, y], [x + w / 2, y], [x + w / 2 - 0.4, y + 0.25], [x - w / 2 + 0.4, y + 0.25]];
  blob(ctx, pts, { off: [0, 0], alpha: 0.45 });
  stroke(ctx, pts, { closed: true, ...o });
}
// small treat (accent)
function treatW(ctx, p, s = 1, { col = ACC, alpha = 1, rot: r = 0 } = {}) {
  const pts = []; for (let k = 0; k < 16; k++) { const t = (k / 16) * M.TAU; pts.push(add(p, rot([Math.cos(t) * 0.09 * s, Math.sin(t) * 0.06 * s], r))); }
  stroke(ctx, pts, { closed: true, fill: col, col, alpha, w: 3 });
}

return { setup, colors, clamp, lerp, ACC, CAM, setCam, toS, add, sub, mul, len, lerp2, rot, ang, frame, cr, plen, resample, morph, ik, limbOutline, setBoil, stroke, dot, ellipse, blob, dog, tutor, leash, jShape, ground, tree, lamppost, pigeon, grassTuft, waves, windowFrame, plant, sofa, rug, treatW };
})();
