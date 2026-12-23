// O cão da página: silhueta contínua, sem contorno, com luz, peito claro e articulações suaves.
// Unidades: altura da cernelha = 1. Olha para a direita; f: -1 espelha.
const Cao = (() => {
const { cr, rot, add, sub, lerp2, lerp, clamp, frame, toS } = Rig;
const COR = { luz: '#F4935F', base: '#E97845', sombra: '#D9652F', longe: '#B9552D', orelha: '#A9481F', claro: '#FBE3C8', escuro: '#2A1A12', coleira: '#193D32', lingua: '#E4727A' };
const POSE = {
  pe: { // dorso, garupa, virilha, barriga, peito
    corpo: [[0.34, 1.04], [0.06, 1.005], [-0.26, 1.01], [-0.52, 0.97], [-0.64, 0.8], [-0.52, 0.62], [-0.2, 0.62], [0.12, 0.54], [0.42, 0.5], [0.62, 0.68], [0.62, 0.92]],
    pescoco: [[0.4, 0.84], [0.6, 1.1], [0.76, 1.38]], cabeca: [0.84, 1.46], rabo: [-0.56, 0.95], ra: 2.15,
    frente: [[0.42, 0.78], [0.38, 0.5], [0.42, 0.24], [0.42, 0.06]], tras: [[-0.42, 0.8], [-0.34, 0.5], [-0.6, 0.27], [-0.56, 0.06]] },
  sentado: {
    corpo: [[-0.02, 1.13], [-0.17, 0.92], [-0.32, 0.64], [-0.47, 0.36], [-0.5, 0.13], [-0.34, 0.02], [-0.06, 0.06], [0.1, 0.3], [0.22, 0.52], [0.34, 0.76], [0.3, 0.98]],
    pescoco: [[0.08, 0.92], [0.18, 1.18], [0.3, 1.42]], cabeca: [0.38, 1.52], rabo: [-0.42, 0.1], ra: 3.2,
    frente: [[0.14, 0.86], [0.17, 0.52], [0.21, 0.24], [0.23, 0.06]], tras: [[-0.24, 0.3], [0.0, 0.3], [-0.24, 0.09], [0.0, 0.055]] },
};
const misto = (a, b, t) => a.map((p, i) => lerp2(p, b[i], t));

function desenha(ctx, o = {}) {
  const f = o.f ?? 1, k = o.k ?? 1, s = 0.5 - Math.cos(Math.PI * clamp(o.sit || 0)) / 2, anda = o.walk || 0, ph = o.phase || 0, lean = o.lean || 0;
  const A = POSE.pe, B = POSE.sentado, sobe = anda * 0.022 * Math.sin(ph * 2), resp = 0.008 * Math.sin((o.wagT || 0) * 2.4);
  const T = frame([o.x || 0, (o.y || 0) + (o.jump || 0)], 0, f, k), P = (p) => toS(T(p));
  const tinta = (() => { const a = P([0, 1.6]), b = P([0, 0.05]), g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, COR.luz); g.addColorStop(0.45, COR.base); g.addColorStop(1, COR.sombra); return g; })();
  const forma = (pts, seg = 10) => { const q = cr(pts, true, seg).map(P); ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
  const linha = (pts, w, cor) => { const q = cr(pts, false, 8).map(P); ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.strokeStyle = cor; ctx.lineWidth = w * px; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); };
  const px = Math.abs(P([1, 0])[0] - P([0, 0])[0]);
  // membro de largura variável: soma de discos ao longo da curva, sem cantos
  const membro = (pts, ws, cor) => {
    const c = cr(pts, false, 14), n = c.length - 1; ctx.fillStyle = cor; ctx.beginPath();
    c.forEach((p, i) => { const u = (i / n) * (ws.length - 1), j = Math.min(ws.length - 2, Math.floor(u)), v = u - j, w = lerp(ws[j], ws[j + 1], v * v * (3 - 2 * v)) / 2 * px, q = P(p); ctx.moveTo(q[0] + w, q[1]); ctx.arc(q[0], q[1], w, 0, 7); });
    ctx.fill();
  };
  const pata = (p, cor, dedos) => {
    const [x, y0] = p, y = y0 - 0.06;
    forma([[x - 0.07, y + 0.1], [x + 0.03, y + 0.125], [x + 0.13, y + 0.09], [x + 0.165, y + 0.035], [x + 0.14, y], [x, y - 0.002], [x - 0.075, y + 0.02]]); ctx.fillStyle = cor; ctx.fill();
    if (dedos) for (const d of [0.075, 0.115]) linha([[x + d, y + 0.012], [x + d - 0.012, y + 0.05]], 0.012, COR.longe);
  };
  const perna = (a, b, fase, tras) => {
    const q = misto(a, b, s), g = anda * (1 - s), gira = g * Math.sin(ph + fase) * 0.4, dobra = g * Math.max(0, Math.cos(ph + fase)) * (tras ? 0.55 : -0.85);
    const topo = add(q[0], [tras ? 0 : lean * 0.05, sobe]), r = q.map((p) => add(topo, rot(sub(p, q[0]), gira)));
    for (let i = 2; i < 4; i++) r[i] = add(r[1], rot(sub(r[i], r[1]), dobra));
    return r;
  };
  const WF = [0.32, 0.185, 0.125, 0.115], WT = [lerp(0.44, 0.5, s), lerp(0.27, 0.34, s), 0.135, 0.115];

  // lado de trás
  const recuo = (q, d) => q.map((p, i) => add(p, [d[0], i < 2 || d[1] > 0 ? d[1] : 0]));
  const fL = perna(recuo(A.frente, [-0.09, 0.02]), recuo(B.frente, [0.1, 0.025]), Math.PI, false), tL = perna(recuo(A.tras, [0.1, -0.03]), recuo(B.tras, [0.1, 0]), 0, true);
  membro(tL, [0.32, 0.22, 0.13, 0.115], COR.longe); pata(tL[3], COR.longe); membro(fL, WF, COR.longe); pata(fL[3], COR.longe);
  // rabo
  const rb = add(lerp2(A.rabo, B.rabo, s), [0, sobe]), ra = lerp(A.ra, B.ra, s) + (o.wag || 0) * Math.sin((o.wagT || 0) * (o.wagSpeed || 9)) * lerp(0.28, 0.12, s) - (o.tailUp || 0) * 0.2 * (1 - s), curva = lerp(-0.42, -0.2, s);
  const rs = [rb]; for (let i = 0; i < 4; i++) rs.push(add(rs[i], rot([0.17, 0], ra + curva * i)));
  if (s > 0.6) rs.forEach((p) => { p[1] = Math.max(p[1], 0.045); });
  membro(rs, [0.15, 0.13, 0.11, 0.085, 0.045], tinta);
  // corpo e pescoço
  const corpo = misto(A.corpo, B.corpo, s).map((p, i) => add(p, [(i < 2 || i > 7 ? lean * 0.06 : 0) + (i > 7 ? resp : 0), sobe]));
  const hA = o.headA || 0, desl = [lean * 0.1, sobe];
  const cab = add(lerp2(A.cabeca, B.cabeca, s), desl), pc = misto(A.pescoco, B.pescoco, s).map((p) => add(p, desl));
  forma(corpo); ctx.fillStyle = tinta; ctx.fill();
  membro(pc, [0.5, 0.42, 0.33], tinta);
  const nuca = add(pc[2], [-0.12, 0.06]); const rente = add(lerp2(corpo[1], corpo[0], 0.35), [0.03, -0.035]);
  forma([add(corpo[1], [0.04, -0.16]), rente, add(lerp2(rente, nuca, 0.45), [0.03, -0.035]), nuca, pc[2], pc[1], pc[0]], 8); ctx.fill();
  // peito claro, recortado no corpo
  ctx.save(); forma(corpo); ctx.clip();
  const pt = corpo[9]; ctx.fillStyle = COR.claro; forma([add(pt, [0.14, 0.3]), add(pt, [-0.01, 0.2]), add(pt, [-0.09, 0.04]), add(pt, [-0.15, -0.16]), add(pt, [-0.02, -0.36]), add(pt, [0.2, -0.2])]); ctx.fill(); ctx.restore();
  // pernas da frente
  const tN = perna(A.tras, B.tras, Math.PI, true), fN = perna(A.frente, B.frente, 0, false);
  membro(tN, WT, tinta); pata(tN[3], tinta, true);
  if (s > 0.3) { ctx.save(); ctx.globalAlpha *= clamp((s - 0.3) * 2); const h = tN[0]; linha([add(h, [-0.1, 0.24]), add(h, [0.12, 0.23]), add(h, [0.31, 0.12]), add(h, [0.35, -0.04]), add(h, [0.24, -0.17])], 0.016, COR.longe); ctx.restore(); }
  membro(fN, WF, tinta); pata(fN[3], tinta, true);
  linha([add(fN[1], [-0.1, 0.13]), add(fN[1], [-0.085, 0.02]), add(fN[1], [-0.065, -0.1])], 0.014, COR.longe);

  // cabeça
  const H = (p) => add(cab, rot(p, hA)), Hs = (l) => l.map(H), m = clamp(o.mouth ?? 0.5), alerta = o.earUp ?? 0.6;
  forma(Hs([[-0.1, 0.12], [-0.15, 0.26 + 0.05 * alerta], [-0.1, 0.37 + 0.06 * alerta], [-0.02, 0.32 + 0.04 * alerta], [0.05, 0.17]])); ctx.fillStyle = COR.longe; ctx.fill();
  // coleira, atrás da mandíbula
  const c0 = lerp2(pc[1], pc[2], 0.4), dir = sub(pc[2], pc[1]), dl = Math.hypot(dir[0], dir[1]), u = [dir[0] / dl, dir[1] / dl], nn = [-u[1], u[0]], larg = 0.168;
  const pc2 = (a, b) => add(add(c0, [nn[0] * a, nn[1] * a]), [u[0] * b, u[1] * b]);
  linha([pc2(larg, 0.035), pc2(0, -0.03), pc2(-larg, 0.01)], 0.072, COR.coleira);
  const anel = pc2(-larg * 0.92, -0.045);
  // língua
  if (m > 0.3) { forma(Hs([[0.2, -0.07], [0.29, -0.07], [0.3, -0.15 - 0.07 * m], [0.25, -0.19 - 0.08 * m], [0.2, -0.15 - 0.06 * m]])); ctx.fillStyle = COR.lingua; ctx.fill(); }
  const cranio = Hs([[-0.2, 0.02], [-0.17, 0.14], [-0.06, 0.215], [0.06, 0.205], [0.14, 0.135], [0.22, 0.095], [0.33, 0.085], [0.39, 0.045], [0.385, -0.02], [0.33, -0.07], [0.2, -0.105], [0.06, -0.15], [-0.1, -0.13]]);
  forma(cranio); ctx.fillStyle = tinta; ctx.fill();
  ctx.save(); forma(cranio); ctx.clip(); forma(Hs([[0.44, 0.03], [0.28, 0.025], [0.17, -0.01], [0.09, -0.07], [0.02, -0.13], [0.08, -0.22], [0.42, -0.2]])); ctx.fillStyle = COR.claro; ctx.fill(); ctx.restore();
  linha(Hs([[0.365, -0.025], [0.3, -0.05], [0.22, -0.045], [0.165, -0.015]]), 0.014, COR.escuro);
  forma(Hs([[0.335, 0.085], [0.385, 0.082], [0.415, 0.05], [0.395, 0.015], [0.355, 0.025], [0.33, 0.055]])); ctx.fillStyle = COR.escuro; ctx.fill();
  const olho = P(H([0.115, 0.075]));
  if ((o.blink || 0) > 0.5) linha(Hs([[0.08, 0.075], [0.115, 0.062], [0.15, 0.075]]), 0.016, COR.escuro);
  else { ctx.fillStyle = COR.escuro; ctx.beginPath(); ctx.arc(olho[0], olho[1], 0.03 * px, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(olho[0] - 0.009 * px, olho[1] - 0.011 * px, 0.0095 * px, 0, 7); ctx.fill(); }
  // orelha dobrada, com balanço leve
  const bal = 0.02 * anda * Math.sin(ph * 2) + (o.jump || 0) * 0.25;
  forma(Hs([[-0.03, 0.185], [-0.12, 0.175], [-0.2, 0.07 + bal], [-0.225, -0.08 + bal], [-0.17, -0.16 + bal], [-0.09, -0.09 + bal], [-0.02, 0.04]])); ctx.fillStyle = COR.orelha; ctx.fill();
  return { ring: P(anel), ringW: T(anel), nose: P(H([0.4, 0.05])), head: P(H([0, 0])), mouthW: T(H([0.32, -0.06])) };
}
return { desenha };
})();
