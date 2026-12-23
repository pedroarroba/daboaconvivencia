{
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { clamp, lerp } = Rig;

/* ---------- conteúdo ---------- */
const etapas = [
  ['relaxado', 'Entender', 'Como o cão aprende, o que o corpo dele diz e o que muda em cada fase da vida.', 'Capítulos 3 a 5'],
  ['v_prepare', 'Preparar', 'Petiscos, equipamentos, a lista de recompensas favoritas e o marcador “Sim!”.', 'Capítulo 6'],
  ['sentar2', 'Base', 'Nome, sentar, deitar, ficar, esperar e vir quando você chama.', 'Capítulos 7 e 8'],
  ['p_farejar', 'Dia a dia', 'Passeio sem puxões, xixi e cocô no lugar certo, visitas, latidos e mordidas.', 'Capítulos 9 a 11'],
  ['tapete2', 'Bem-estar', 'Medos leves, relaxar no tapete e a hora de procurar um veterinário.', 'Capítulo 12'],
  ['nome2', 'Praticar', 'O plano de 21 dias e o diário para enxergar o progresso.', 'Capítulos 13 e 14']];
$('#etapas').innerHTML = etapas.map(([i, t, d, c]) => `<li><div class="fig"><img src="img/${i}.png" alt=""></div><h3>${t}</h3><p>${d}</p><small>${c}</small></li>`).join('');

const paginas = [[4, 'Como os cães aprendem'], [5, 'O corpo do cão fala o tempo todo'], [7, 'Cada fase da vida'], [12, 'Sentar, passo a passo'], [15, 'A escada do chamado'], [16, 'Guia frouxa'], [20, 'Latidos, mordidas e visitas'], [23, 'Plano de 21 dias']];
$('#paginas').innerHTML = paginas.map(([p, t]) => `<button type="button" data-p="${p}"><img src="img/p${p}.webp" width="868" height="1228" alt="Página ${p} do ebook"><span>${t}, p. ${p}</span></button>`).join('');

const fases = [
  ['filhote', 'Filhotes', 'Socialização segura com pessoas, sons e lugares, sem forçar. Sessões muito curtas, com pausas para dormir e brincar.'],
  ['adolescente', 'Adolescentes', 'Consistência e revisão. A resposta pode cair por um tempo, e isso não é teimosia.'],
  ['adulto', 'Adultos', 'Novas rotinas e troca de hábitos indesejados por alternativas. Recém-adotados precisam de tempo para se adaptar.'],
  ['idoso', 'Idosos', 'Exercícios adaptados, menos esforço físico e mais estímulo mental, em piso confortável e antiderrapante.']];
$('#leque').innerHTML = fases.map(([i, t, d], k) => `<button type="button" aria-pressed="${k === 0}"><img src="img/${i}.jpg" alt=""><div><b>${t}</b><span>${d}</span></div></button>`).join('');

const dias = [
  ['Recompensas', 'Teste 4 ou 5 opções e monte o ranking do seu cão.'], ['Marcador', 'Apresente o “Sim!”.'], ['Nome', 'Duas sessões curtas em um cômodo calmo.'], ['Atenção', 'Marque e recompense olhares espontâneos.'], ['Sentar', 'Com isca, em poucas repetições.'], ['Ambiente', 'Guarde objetos, defina a área de descanso e a rotina de xixi.'], ['Dia leve', 'Farejar, brincar e revisar o exercício mais fácil.'],
  ['Deitar', 'Com isca, em superfície macia.'], ['Sentar', 'Mão vazia, mesmo gesto.'], ['Esperar', 'Antes da tigela ou da porta, com a palavra de liberação.'], ['Chamado', 'Dentro de casa, brincando de esconder.'], ['Guia frouxa', 'Em local calmo, recompense ao seu lado.'], ['Relaxar', 'Exercício do tapete, cerca de 5 minutos.'], ['Dia leve e revisão', 'Repita o que foi mais difícil, sem pressa.'],
  ['Distração leve', 'Nome e sentar com um brinquedo parado no chão.'], ['Novo ambiente', 'Quintal ou área tranquila.'], ['Chamado', 'Guia longa, em área segura e cercada.'], ['Passeio curto', 'Guia frouxa e pausas para farejar.'], ['Ajuste', 'Aumente um “D” (duração, distância ou distração) no exercício mais firme.'], ['Consolidação leve', 'Sessões curtas misturando exercícios.'], ['Avaliação', 'Preencha o diário e defina os próximos objetivos.']];
const semanas = ['Fundamentos', 'Construindo habilidades', 'Aplicando no dia a dia'];
$('#dias').innerHTML = dias.map((d, i) => `<button type="button" class="on${[6, 13, 19].includes(i) ? ' leve' : ''}" aria-label="Dia ${i + 1}: ${d[0]}" aria-pressed="false">${i + 1}</button>`).join('');
const bDias = $$('#dias button');
function mostraDia(i) {
  bDias.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#dia').innerHTML = `<small>Semana ${Math.floor(i / 7) + 1}: ${semanas[Math.floor(i / 7)]}</small><h3>Dia ${i + 1}. ${dias[i][0]}</h3><p>${dias[i][1]}</p>`;
}
mostraDia(0);
bDias.forEach((b, i) => b.onclick = () => mostraDia(i));

$('#folhas').innerHTML = [6, 7, 5, 4, 3].map((k, i) => `<img src="img/k${k}.webp" style="--i:${i}" alt="" loading="lazy">`).join('');

/* ---------- interações ---------- */
const bLeque = $$('#leque button');
bLeque.forEach((b) => { const abre = () => bLeque.forEach((x) => x.setAttribute('aria-pressed', x === b)); b.onclick = abre; b.onpointerenter = (e) => e.pointerType === 'mouse' && abre(); });

const pg = $('#paginas'), anda = (d) => pg.scrollBy({ left: d * Math.max(326, pg.clientWidth * 0.6), behavior: calmo ? 'auto' : 'smooth' });
$('#ant').onclick = () => anda(-1); $('#prox').onclick = () => anda(1);
pg.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); anda(d); } });
const zoom = $('#zoom');
$$('#paginas button').forEach((b) => b.onclick = () => { const i = zoom.querySelector('img'); i.src = `img/p${b.dataset.p}.webp`; i.alt = b.innerText; zoom.showModal(); });
$('#fecha').onclick = () => zoom.close();
zoom.onclick = (e) => { if (e.target === zoom) zoom.close(); };

/* livro acompanha o ponteiro */
const livro = $('#livro');
let mira = 0;
$('.hero').addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || calmo) return;
  const r = $('.hero').getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  livro.style.setProperty('--ry', `${-20 + x * 22}deg`); livro.style.setProperty('--rx', `${2 - y * 8}deg`);
  mira = -y;
});

/* barra de compra no celular: some na abertura e na oferta */
const fora = { hero: true, oferta: false };
const obBarra = new IntersectionObserver((es) => { for (const e of es) fora[e.target.id === 'inicio' ? 'hero' : 'oferta'] = e.isIntersecting; $('#barra').classList.toggle('ve', !fora.hero && !fora.oferta); });
obBarra.observe($('#inicio')); obBarra.observe($('#oferta'));

/* o calendário vai se preenchendo com a rolagem */
if (!calmo) {
  const enche = () => { const r = $('#dias').getBoundingClientRect(), p = clamp((innerHeight * 0.95 - r.top) / (innerHeight * 0.55)); bDias.forEach((b, i) => b.classList.toggle('on', i < Math.ceil(p * 21))); };
  addEventListener('scroll', enche, { passive: true }); enche();
}

/* vídeos: tocam só quando aparecem */
$$('.videos figure').forEach((f) => {
  const v = f.querySelector('video'), b = f.querySelector('.play'); let quer = !calmo;
  const pinta = () => { b.textContent = v.paused ? 'Assistir' : 'Pausar'; b.setAttribute('aria-label', `${b.textContent}: ${f.querySelector('figcaption').textContent}`); };
  v.onplay = v.onpause = pinta; pinta();
  b.onclick = () => { quer = v.paused; quer ? v.play().catch(() => {}) : v.pause(); };
  const obV = new IntersectionObserver(([e]) => { e.isIntersecting && quer ? v.play().catch(() => {}) : v.pause(); }, { threshold: 0.35 });
  obV.observe(f);
});

/* ---------- cenas desenhadas ---------- */
const GENTE = { ink: '#193D32', fill: '#F7F3E9' };
// roda uma cena só quando ela está na tela
function cena(cv, desenha) {
  const ctx = cv.getContext('2d'); let w = 0, h = 0, vendo = false, ant = 0, t = 0, id = 0;
  const quadro = (agora) => {
    const dt = Math.min(0.05, (agora - ant) / 1000 || 0); ant = agora; t += dt;
    const k = cv.width / w; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, w, h);
    Rig.setup({ w, lw: clamp(h / 105, 2, 3.4) }); desenha(ctx, w, h, t, dt);
    if (vendo && !calmo) id = requestAnimationFrame(quadro);
  };
  const mede = () => { const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); w = cv.clientWidth; h = cv.clientHeight; if (!w || !h) return; cv.width = w * k; cv.height = h * k; cancelAnimationFrame(id); quadro(performance.now()); };
  const obT = new ResizeObserver(mede), obVe = new IntersectionObserver(([e]) => { vendo = e.isIntersecting; cancelAnimationFrame(id); if (vendo && !calmo) id = requestAnimationFrame(quadro); });
  obT.observe(cv); obVe.observe(cv);
  return { redesenha: () => quadro(performance.now()) };
}
const suave = (a, b, dt, v = 5) => lerp(a, b, 1 - Math.exp(-v * dt));
function balao(ctx, texto, x, y, s, cor = '#F7F3E9', tinta = '#193D32') {
  if (s <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.font = '400 26px "DM Serif Display", Georgia, serif';
  const w = ctx.measureText(texto).width + 32; ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(-w / 2, -44, w, 44, 22); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(8, -3); ctx.lineTo(0, 11); ctx.fill();
  ctx.fillStyle = tinta; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, 0, -21); ctx.restore();
}

/* abertura: o cão chega, senta ao lado do livro; a guia vira o chão */
{
  let festa = 9, cabeca = 0.2;
  const s = cena($('#cHero'), (ctx, w, h, t, dt) => {
    const cel = innerWidth <= 800, S = cel ? 88 : 104, chao = h - 56;
    const lr = livro.getBoundingClientRect(), alvo = lr.right + (cel ? 78 : 104);
    const X = (alvo - w / 2) / S, chega = calmo ? 1 : clamp(t / 2.4), e = 1 - (1 - chega) ** 2;
    festa += dt; cabeca = suave(cabeca, 0.2 + mira * 0.5, dt, 4);
    const x = lerp(w / 2 / S + 1.2, X, e), sit = calmo ? 1 : clamp((t - 2.3) / 0.5), pulo = festa < 0.9 ? Math.abs(Math.sin(festa * 7)) * 0.32 : 0;
    Rig.setCam({ x: 0, y: 0, s: S, cy: chao });
    // sombra
    ctx.fillStyle = '#10291F'; ctx.beginPath(); ctx.ellipse(w / 2 + x * S, chao + 6, S * 0.85, 7, 0, 0, 7); ctx.fill();
    const d = Cao.desenha(ctx, { x, f: -1, sit: sit * (festa < 0.9 ? 0.55 : 1), walk: 1 - clamp((t - 2.0) / 0.4) * (calmo ? 0 : 1) - (calmo ? 1 : 0), phase: t * 9, jump: pulo, headA: cabeca, mouth: 0.55, wag: 0.9, wagT: t, wagSpeed: festa < 3 ? 20 : 9, earUp: 1, blink: t % 3.7 < 0.13 ? 1 : 0 });
    // guia: da coleira até o chão, e pelo chão até a outra ponta
    const [rx, ry] = d.ring, y0 = chao + 10;
    ctx.strokeStyle = '#E97845'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(rx, ry);
    ctx.bezierCurveTo(rx - 14, ry + 46, rx - 34, y0, rx - 88, y0);
    for (let px = rx - 88; px > -20; px -= 12) ctx.lineTo(px, y0 + Math.sin((rx - 88 - px) / 90 + t * 0.7) * 5 * clamp((rx - 88 - px) / 120));
    ctx.stroke();
    if (festa < 0.35) { const p = festa / 0.35, [mx, my] = d.nose; ctx.fillStyle = '#F7F3E9'; ctx.beginPath(); ctx.arc(lerp(mx - 130, mx, p), my - Math.sin(p * Math.PI) * 50, 6, 0, 7); ctx.fill(); }
    const b = festa < 2.2 && festa > 0.3 ? clamp((festa - 0.3) * 6) * clamp((2.2 - festa) * 6) : 0;
    balao(ctx, '“Sim!”', d.head[0] - 6, d.head[1] - S * 0.55, b);
  });
  $('#petisco').onclick = () => { festa = calmo ? 1 : 0; s.redesenha(); };
}

/* passeio em três momentos */
{
  let est = 0, desde = 0, manual = false, X = 0, fT = 0, fD = 0, vel = 1.2, folga = 0, inc = 1, pist = 9;
  const bs = $$('#passos button');
  const vai = (i) => { est = i; desde = 0; if (i === 2) pist = 0; bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); };
  const s = cena($('#cPasseio'), (ctx, w, h, t, dt) => {
    desde += dt; pist += dt;
    if (!manual && !calmo && desde > [4.6, 3.6, 5.6][est]) vai((est + 1) % 3);
    const a = calmo ? 99 : dt, alvoFolga = est === 0 ? 0 : est === 1 ? clamp((desde - 1.4) / 1.4) * 0.45 : 0.9;
    vel = suave(vel, [1.35, 0, 1][est], a, est === 1 ? 9 : 4); folga = suave(folga, alvoFolga, a, 5); inc = suave(inc, est === 0 || (est === 1 && desde < 1.4) ? 1 : 0, a, 6);
    X += vel * dt; fT += vel * dt * 5; fD += (vel + inc * 0.45) * dt * 7;
    const S = clamp(h / 4.5, 56, 94), chao = h - S * 0.75, meio = w / S / 2 + 2;
    const cx = X + 1.3; Rig.setCam({ x: cx, y: 0, s: S, cy: chao });
    // fundo que passa
    const G = { ink: '#7C9A7C', fill: '#C9D6C5' }; Rig.colors(G);
    for (let k = Math.floor((cx - meio) / 5.2); k <= Math.ceil((cx + meio) / 5.2); k++) { (k % 3 ? Rig.tree : Rig.lamppost)(ctx, k * 5.2 + 1.4, 0, k % 2 ? 0.92 : 0.78); Rig.grassTuft(ctx, k * 5.2 + 3.6, 0, 1); }
    Rig.waves(ctx, cx - meio, cx + meio, 0, 1, { rows: 2, col: '#9DB398' });
    Rig.colors(GENTE); Rig.ground(ctx, cx - meio, cx + meio);
    const andando = clamp(vel), tut = Rig.tutor(ctx, { x: X, walk: andando, phase: fT, lean: inc * andando * 0.2 - (est === 1 ? 0.05 : 0), handR: [lerp(0.6, 0.95, inc), lerp(1.45, 1.92, inc)], handTypeR: 'fist', handTypeL: 'pocket', headA: lerp(-0.18, -0.05, inc) });
    const perto = lerp(1.95, 2.6, inc), feliz = est === 2 ? 1 : 0;
    const d = Cao.desenha(ctx, { x: X + perto, walk: clamp(andando + inc * 0.35 * (est === 1 ? 0.4 : 1), 0, 1), phase: fD, lean: inc, headA: lerp(0.18, -0.08, inc) + 0.12 * feliz * Rig.clamp(1 - Math.abs(pist - 0.5) * 2), mouth: 0.5, wag: 0.5 + feliz * 0.5, wagT: t, wagSpeed: 12, tailUp: 0.35, earUp: 0.6 + 0.4 * feliz });
    Rig.leash(ctx, tut.handN, d.ringW, folga, { w: 4, col: '#193D32' });
    if (pist < 0.5) { const p = pist / 0.5, q = Rig.lerp2(tut.handN, d.mouthW, p * p); Rig.treatW(ctx, [q[0], q[1] + 0.2 * Math.sin(Math.PI * p)], 1.4, { col: '#193D32' }); }
    const cab = Rig.toS(tut.head), b = est === 1 && desde > 0.2 ? clamp((desde - 0.2) * 6) : est === 2 && pist < 2.4 ? clamp(pist * 6) * clamp((2.4 - pist) * 6) : 0;
    balao(ctx, est === 1 ? 'Parei.' : '“Sim!”', cab[0] + S * 1.15, cab[1] + S * 0.02, b * clamp(S / 80, 0.75, 1), '#193D32', '#F7F3E9');
  });
  bs.forEach((b, i) => b.onclick = () => { manual = true; vai(i); if (calmo) { desde = 3; s.redesenha(); } });
}

}
