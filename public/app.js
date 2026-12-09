/* ViniSim — simulador de lucro */
(() => {
'use strict';
const $ = i => document.getElementById(i);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl = n => (n < -.5 ? '-' : '') + 'R$ ' + Math.round(Math.abs(n)).toLocaleString('pt-BR');
const kf = n => { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e6 ? s + (+(a / 1e6).toFixed(2)).toLocaleString('pt-BR') + ' mi' : a >= 1e3 ? s + Math.round(a / 1e3) + ' mil' : s + Math.round(a); };
const kb = n => (n < 0 ? '-' : '') + 'R$ ' + kf(Math.abs(n));
const n1 = n => (Math.round(n * 10) / 10).toLocaleString('pt-BR');
const pc = n => Math.round(n * 100) + '%';
const clone = o => JSON.parse(JSON.stringify(o));
const G = window.gsap;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tap = () => { try { window.Android && Android.tap(); } catch (e) {} };
{ const ab = document.getElementById('apkBtn'); if (ab) { if (window.Android) ab.remove(); else fetch('ViniSim.apk', { method: 'HEAD' }).then(r => { if (!r.ok) ab.remove(); }).catch(() => ab.remove()); } }
/* paleta de câmera térmica: frio (azul) para prejuízo, quente (roxo, vermelho, laranja, amarelo) para lucro */
const HEAT = ['#14052e', '#3b0a6e', '#7a1590', '#bf2a74', '#e8473d', '#f7861d', '#fcc83a', '#fff4c4'];
const COLD = ['#0a1640', '#173a9a', '#3a74ec', '#86c0ff'];
const hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const ramp = A => t => { t = Math.max(0, Math.min(1, t || 0)); const q = t * (A.length - 1), i = Math.min(A.length - 2, Math.floor(q)), f = q - i, a = hx(A[i]), b = hx(A[i + 1]);
  return '#' + a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, '0')).join(''); };
const heat = ramp(HEAT), cold = ramp(COLD);
const stops = (fn, a, b, n = 6, op) => Array.from({length: n}, (_, i) => `<stop offset="${i / (n - 1)}" stop-color="${fn(a + (b - a) * i / (n - 1))}"${op ? ` stop-opacity="${op(i / (n - 1))}"` : ''}/>`).join('');
const PAL = [heat(.84), heat(.5), heat(.68), heat(.32), heat(.95), cold(.6)];
const nice = (mn, mx, n = 4) => { const raw = (mx - mn || 1) / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p, st = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  const a = Math.floor(mn / st - 1e-9) * st, b = Math.ceil(mx / st + 1e-9) * st, t = []; for (let v = a; v <= b + st / 2; v += st) t.push(Math.abs(v) < st / 1e6 ? 0 : v); return {mn: a, mx: b, t}; };
const n0 = v => Math.round(v).toLocaleString('pt-BR');
const hasSub = (Q = P) => Q.p.some(p => p.t === 'sub');
const cliTxt = (w, Q = P) => { const s = Q.p.some(p => p.t === 'sub'), o = Q.p.some(p => p.t === 'one');
  return s && o ? `${Math.round(w.cli)} + ${Math.round(w.un)} vendas` : s ? String(Math.round(w.cli)) : `${Math.round(w.un)} vendas`; };

/* ---------- dados ---------- */
const SUBF = [['c0','Clientes no início',0,50,1,''],['nc','Novos clientes por mês',0,30,.5,''],['ch','Cancelamento (% ao mês)',0,20,.5,'%'],['pr','Mensalidade',0,5000,10,'R$'],['st','Implantação (uma vez por cliente novo)',0,20000,100,'R$'],['cv','Custo por cliente ativo (por mês)',0,1000,5,'R$']];
const ONEF = [['q','Vendas por mês',0,500,1,''],['pr','Preço de venda',0,5000,5,'R$'],['cv','Custo de cada venda',0,5000,5,'R$']];
const GF = {
  gGrow: [['gn','Crescimento das vendas novas (% ao mês)',0,20,.5,'%']],
  gCost: [['fixo','Custos fixos por mês (equipe, aluguel, sistemas)',0,50000,100,'R$'],['mkt','Marketing por mês',0,20000,50,'R$'],['tax','Impostos (% da receita)',0,30,.5,'%'],['pay','Taxas de pagamento (% da receita)',0,10,.1,'%'],['com','Comissão de venda (% das vendas novas)',0,30,.5,'%']],
  gPlan: [['inv','Investimento inicial',0,200000,500,'R$'],['reaj','Reajuste anual de preços e custos (%)',0,20,.5,'%'],['m','Meses da previsão',6,60,1,'']]
};
const PRE = {
  saas: {nome:'Software por assinatura',ic:'S',d:'Planos mensais com implantação',p:[{t:'sub',n:'Plano Essencial',c0:1,nc:1,ch:3,pr:890,st:3000,cv:80},{t:'sub',n:'Plano Pro',c0:0,nc:.3,ch:2,pr:1790,st:5000,cv:150}],gn:2,fixo:7000,mkt:1500,tax:6,pay:2,com:10,inv:20000,reaj:5,m:24,cen:'real',s:[{n:'Você',p:60},{n:'Sócio 2',p:40}]},
  serv: {nome:'Serviço mensal',ic:'A',d:'Agência ou consultoria com projetos pontuais',p:[{t:'sub',n:'Gestão mensal',c0:3,nc:1,ch:5,pr:2500,st:0,cv:600},{t:'one',n:'Projeto pontual',q:.5,pr:6000,cv:2000}],gn:2,fixo:4000,mkt:800,tax:8,pay:1,com:5,inv:5000,reaj:5,m:24,cen:'real',s:[{n:'Você',p:100}]},
  loja: {nome:'Loja de produtos',ic:'L',d:'Produtos avulsos e um clube de assinatura',p:[{t:'one',n:'Produto A',q:80,pr:120,cv:55},{t:'one',n:'Produto B',q:30,pr:260,cv:110},{t:'sub',n:'Clube de assinatura',c0:0,nc:5,ch:8,pr:89,st:0,cv:45}],gn:4,fixo:3500,mkt:1500,tax:6,pay:3.5,com:0,inv:25000,reaj:5,m:24,cen:'real',s:[{n:'Você',p:50},{n:'Sócio 2',p:50}]}
};
const NEWP = {sub:{t:'sub',n:'Novo plano',c0:0,nc:1,ch:3,pr:500,st:0,cv:50}, one:{t:'one',n:'Novo produto',q:10,pr:100,cv:40}};
const KEY = 'viniSim.v1';
let P, ideas = {};
try { const sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv) { P = sv.cur; ideas = sv.ideas || {}; } } catch (e) {}
if (!P || !Array.isArray(P.p)) P = clone(PRE.saas);
if (!P.s) P.s = [{n:'Você',p:100}];
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({cur:P, ideas})); } catch (e) {} };

/* ---------- modelo (mesma conta da calculadora) ---------- */
const FX = {pes:{g:.7,c:1.5}, real:{g:1,c:1}, oti:{g:1.3,c:.7}};
const CEN = {pes: 'Pessimista', real: 'Realista', oti: 'Otimista'};
function sim(cen, Q = P) {
  const f = FX[cen] || FX.real, M = Math.min(60, Math.max(6, Math.round(Q.m || 24))), g = (Q.gn || 0) / 100;
  const st = Q.p.map(p => ({cli: p.t === 'sub' ? (+p.c0 || 0) : 0, rev:0, cont:0, newc:0, end:0}));
  let caixa = -(Q.inv || 0); const rows = [];
  for (let k = 1; k <= M; k++) {
    const inf = (1 + (Q.reaj || 0) / 100) ** Math.floor((k - 1) / 12), gr = f.g * (1 + g) ** (k - 1);
    let cli = 0, un = 0, rRec = 0, rec = 0, vari = 0, novas = 0, nw = 0;
    Q.p.forEach((p, j) => {
      const s = st[j]; let r, v, nv;
      if (p.t === 'sub') {
        const n = (+p.nc || 0) * gr; s.cli = s.cli * (1 - Math.min(1, (+p.ch || 0) * f.c / 100)) + n;
        r = s.cli * p.pr * inf + n * p.st * inf; v = s.cli * p.cv * inf; nv = n * (+p.st + +p.pr) * inf;
        cli += s.cli; rRec += s.cli * p.pr * inf; nw += n; s.newc += n; s.end = s.cli;
      } else {
        const q = (+p.q || 0) * gr; r = q * p.pr * inf; v = q * p.cv * inf; nv = r; un += q; nw += q; s.newc += q; s.end = q;
      }
      const dir = r * ((Q.tax || 0) + (Q.pay || 0)) / 100 + nv * (Q.com || 0) / 100;
      s.rev += r; s.cont += r - v - dir; rec += r; vari += v; novas += nv;
    });
    const imp = rec * (Q.tax || 0) / 100, tx = rec * (Q.pay || 0) / 100, com = novas * (Q.com || 0) / 100, fix = (Q.fixo || 0) * inf, mk = (Q.mkt || 0) * inf;
    const custo = imp + tx + com + vari + fix + mk, lucro = rec - custo; caixa += lucro;
    rows.push({k, cli, un, nw, rRec, rec, imp, tx, com, vari, fix, mk, custo, lucro, caixa});
  }
  const cx = [-(Q.inv || 0), ...rows.map(r => r.caixa)];
  let j = -1; cx.forEach((v, i) => { if (v < -.5) j = i; }); const pb = j < 0 ? 0 : j === M ? null : j + 1;
  let b = -1; rows.forEach((r, i) => { if (r.lucro <= 0) b = i; }); const be = b < 0 ? 1 : b === M - 1 ? null : b + 2;
  let mi = 0; cx.forEach((v, i) => { if (v < cx[mi]) mi = i; });
  const T = k => rows.reduce((a, r) => a + r[k], 0);
  return {rows, cx, pb, be, mi, minC: Math.min(0, cx[mi]), M, st, f,
    tot: {rec:T('rec'), imp:T('imp'), tx:T('tx'), com:T('com'), vari:T('vari'), fix:T('fix'), mk:T('mk'), lucro:T('lucro'), custo:T('custo'), nw:T('nw')}};
}
const mes = (v, M) => v == null ? `não chega em ${M} meses` : v === 0 ? 'desde o início' : 'mês ' + v;
const mesC = v => v == null ? 'não chega' : v === 0 ? 'no início' : 'mês ' + v;

/* ---------- animação de números ---------- */
function count(el, val, fmt, dur = .7) {
  if (!el) return;
  if (el._t) { el._t.kill(); el._t = null; }
  const from = el._c ?? 0; el._v = val;
  if (RM || dur === 0 || !isFinite(from) || from === val) { el._c = val; el.textContent = fmt(val); return; }
  const o = {v: from};
  el._t = G.to(o, {v: val, duration: dur, ease: 'power3.out', onUpdate: () => { el._c = o.v; el.textContent = fmt(o.v); }, onComplete: () => { el._c = val; el.textContent = fmt(val); }});
}
const setTxt = (el, t) => { if (el) el.textContent = t; };

/* ---------- SVG ---------- */
const sz = svg => ({W: svg.clientWidth || svg.parentNode.clientWidth || 320, H: svg.clientHeight || svg.parentNode.clientHeight || 200});
function revealClip(svg, W, H) { return `<clipPath id="${svg.id}_c"><rect x="-10" y="-20" width="${W + 20}" height="${H + 40}"/></clipPath>`; }
function playReveal(svg, W) {
  const r = svg.querySelector(`#${svg.id}_c rect`); if (!r || RM) return;
  G.fromTo(r, {attr: {width: 0}}, {attr: {width: W + 20}, duration: 1.25, ease: 'power3.inOut'});
}

let S = null, sel = null, cur = 'painel';
const R = () => S[P.cen];

/* ---------- gráfico de caixa ---------- */
function drawCash(anim) {
  const svg = $('cash'), {W, H} = sz(svg); if (!S) return;
  const r = R(), A = r.cx, Lo = S.pes.cx, Hi = S.oti.cx, n = A.length;
  const pl = 44, pr = 8, pt = 18, pb = 22;
  let mx = Math.max(0, ...A, ...Lo, ...Hi), mn = Math.min(0, ...A, ...Lo, ...Hi); const TK = nice(mn, mx * 1.03, 4); mn = TK.mn; mx = TK.mx;
  const x = i => pl + (W - pl - pr) * i / (n - 1), y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
  const smooth = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  const pts = A.map((v, i) => [x(i), y(v)]);
  let o = `<defs>${revealClip(svg, W, H)}<linearGradient id="cashL" gradientUnits="userSpaceOnUse" x1="0" y1="${y(mn)}" x2="0" y2="${y(mx)}">${stops(heat, .22, .96, 7)}</linearGradient><linearGradient id="cashA" gradientUnits="userSpaceOnUse" x1="0" y1="${y(mx)}" x2="0" y2="${y(0)}">${stops(t => heat(.9 - t * .5), 0, 1, 5, t => (.42 * (1 - t)).toFixed(2))}</linearGradient>
  <filter id="glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
  TK.t.forEach(v => { o += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.05)"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end">${kf(v)}</text>`; });
  o += `<g clip-path="url(#${svg.id}_c)">`;
  o += `<polygon fill="rgba(255,255,255,.07)" points="${Hi.map((v, i) => x(i) + ',' + y(v)).join(' ')} ${Lo.map((v, i) => x(i) + ',' + y(v)).reverse().join(' ')}"/>`;
  o += `<path fill="url(#cashA)" d="M${x(0)},${y(0)} ${pts.map(p => 'L' + p[0] + ',' + p[1]).join(' ')} L${x(n - 1)},${y(0)}Z"/>`;
  o += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.28)" stroke-dasharray="3 4"/>`;
  o += `<path d="${smooth(pts)}" fill="none" stroke="url(#cashL)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" filter="url(#glow)"/>`;
  o += `</g>`;
  const mk = [];
  if (r.minC < 0) mk.push(`<g class="mk"><circle cx="${x(r.mi)}" cy="${y(A[r.mi])}" r="5.5" fill="var(--cold)" stroke="#09090b" stroke-width="2.5"/></g>`);
  if (r.pb) mk.push(`<g class="mk"><circle cx="${x(r.pb)}" cy="${y(A[r.pb])}" r="5.5" fill="#fff" stroke="${heat(.8)}" stroke-width="2.5"/><text x="${Math.min(W - 40, Math.max(pl + 26, x(r.pb)))}" y="${y(A[r.pb]) - 12}" text-anchor="middle" style="fill:#fff;font-weight:600">volta aqui</text></g>`);
  o += mk.join('');
  const step = Math.ceil(n / 6); for (let i = 0; i < n; i += step) o += `<text x="${x(i)}" y="${H - 4}" text-anchor="${i ? 'middle' : 'start'}">${i ? 'm' + i : 'início'}</text>`;
  const si = sel == null ? n - 1 : Math.min(sel, n - 1);
  o += `<g id="scrub"><line x1="${x(si)}" x2="${x(si)}" y1="${pt}" y2="${H - pb}" stroke="rgba(255,255,255,.35)"/><circle cx="${x(si)}" cy="${y(A[si])}" r="7" fill="#09090b" stroke="#fff" stroke-width="3"/></g>`;
  svg.innerHTML = o; svg._g = {pl, pr, W, n};
  readout(si);
  if (anim && !RM) {
    playReveal(svg, W);
    G.from(svg.querySelectorAll('.mk'), {scale: 0, transformOrigin: '50% 50%', duration: .6, ease: 'back.out(3)', delay: .9, stagger: .15});
    G.from('#scrub', {opacity: 0, duration: .4, delay: 1.1});
  }
}
function readout(i) {
  const r = R();
  if (i === 0) { $('ro').innerHTML = `<span class="rm">Início</span><span>Caixa<b class="${r.cx[0] < 0 ? 'neg' : ''}">${brl(r.cx[0])}</b></span><span>Investimento<b>${brl(P.inv || 0)}</b></span>`; return; }
  const w = r.rows[i - 1];
  $('ro').innerHTML = `<span class="rm">Mês ${w.k}</span><span>Caixa<b class="${w.caixa < 0 ? 'neg' : ''}">${brl(w.caixa)}</b></span><span>Lucro<b class="${w.lucro < 0 ? 'neg' : ''}">${brl(w.lucro)}</b></span><span>Clientes<b>${cliTxt(w)}</b></span><span>Custo<b>${brl(w.custo)}</b></span><span>Receita<b>${brl(w.rec)}</b></span>`;
}
const pick = e => {
  const svg = $('cash'), g = svg._g; if (!g) return;
  const b = svg.getBoundingClientRect();
  const i = Math.max(0, Math.min(g.n - 1, Math.round((e.clientX - b.left - g.pl) / (g.W - g.pl - g.pr) * (g.n - 1))));
  if (i !== sel) { sel = i; drawCash(false); }
};
$('cash').addEventListener('pointerdown', pick); $('cash').addEventListener('pointermove', e => { if (e.buttons || e.pointerType !== 'mouse') pick(e); });

/* ---------- velocímetro de margem ---------- */
function drawGauge(anim) {
  const svg = $('gauge'), {W, H} = sz(svg), r0 = R(), L = r0.rows.at(-1);
  const m = L.rec ? L.lucro / L.rec : 0, lo = -.4, hi = .6, t = Math.max(0, Math.min(1, (m - lo) / (hi - lo)));
  const cx = W / 2, cy = H * .6, r = Math.min(W / 2 - 10, H * .52), A0 = 150, SW = 240;
  const P2 = a => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = P2(A0), [x1, y1] = P2(A0 + SW);
  const arc = `M${x0},${y0} A${r},${r} 0 1 1 ${x1},${y1}`;
  let o = `<defs><linearGradient id="gg" x1="0" y1="1" x2="1" y2="0">${stops(heat, .25, .95, 6)}</linearGradient></defs>`;
  o += `<path d="${arc}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="12" stroke-linecap="round"/>`;
  for (let i = 0; i <= 10; i++) { const a = (A0 + SW * i / 10) * Math.PI / 180, r1 = r - 14, r2 = r - (i % 5 ? 18 : 22);
    o += `<line x1="${cx + r1 * Math.cos(a)}" y1="${cy + r1 * Math.sin(a)}" x2="${cx + r2 * Math.cos(a)}" y2="${cy + r2 * Math.sin(a)}" stroke="rgba(255,255,255,${i === 4 ? .6 : .18})" stroke-width="${i === 4 ? 2 : 1}"/>`; }
  o += `<path id="gArc" d="${arc}" fill="none" stroke="${m < 0 ? 'var(--cold)' : 'url(#gg)'}" stroke-width="12" stroke-linecap="round" pathLength="100" stroke-dasharray="${t * 100} 100"/>`;
  o += `<g id="gNd" transform="rotate(${A0 + SW * t} ${cx} ${cy})"><line x1="${cx}" y1="${cy}" x2="${cx + r - 26}" y2="${cy}" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g><circle cx="${cx}" cy="${cy}" r="7" fill="#09090b" stroke="#fff" stroke-width="2.5"/>`;
  o += `<text x="${cx}" y="${cy + 30}" text-anchor="middle" id="gV" style="font-size:22px;font-weight:700;fill:${m < 0 ? 'var(--bad)' : '#fff'}">${pc(m)}</text><text x="${cx}" y="${cy + 46}" text-anchor="middle">margem no mês ${r0.M}</text>`;
  svg.innerHTML = o;
  if (anim && !RM) {
    const pr = {t: 0}; const arcEl = $('gArc'), nd = $('gNd'), tv = $('gV');
    G.to(pr, {t, duration: 1.6, ease: 'elastic.out(1,.55)', onUpdate() {
      const tt = Math.max(0, pr.t); arcEl.setAttribute('stroke-dasharray', `${Math.min(100, tt * 100)} 100`);
      nd.setAttribute('transform', `rotate(${A0 + SW * pr.t} ${cx} ${cy})`); tv.textContent = pc(lo + (hi - lo) * Math.min(1, tt)); },
      onComplete() { tv.textContent = pc(m); }});
  }
}

/* ---------- cascata ---------- */
document.addEventListener('click', e => { const b = e.target.closest('.per button'); if (!b || b.disabled) return; tap(); PER = b.dataset.per; drawWF(true); });
document.addEventListener('input', e => { if (e.target.id !== 'perMesR') return; PERM = +e.target.value; drawWF(false); });
let PER = 'all', PERM = 1;
function perTot() {
  const r = R(), M = r.M, ks = ['rec', 'imp', 'tx', 'com', 'vari', 'fix', 'mk', 'lucro'];
  let a = 0, b = M, div = 1, lab, sub;
  if (PER === 'm') { PERM = Math.min(Math.max(1, PERM), M); a = PERM - 1; b = PERM; lab = 'Lucro no mês ' + PERM; sub = 'Mês ' + PERM + ', da receita até o lucro'; }
  else if (PER === 'avg') { div = M; lab = 'Lucro médio por mês'; sub = 'Média dos ' + M + ' meses, da receita até o lucro'; }
  else if (PER === 'a1') { b = Math.min(12, M); lab = 'Lucro no ano 1'; sub = 'Soma dos meses 1 a ' + b + ', da receita até o lucro'; }
  else if (PER === 'a2' && M > 12) { a = 12; b = Math.min(24, M); lab = 'Lucro no ano 2'; sub = 'Soma dos meses 13 a ' + b + ', da receita até o lucro'; }
  else { lab = 'Lucro em ' + M + ' meses'; sub = 'Soma dos ' + M + ' meses, da receita até o lucro'; }
  const t = {}; ks.forEach(k => { t[k] = r.rows.slice(a, b).reduce((s, w) => s + w[k], 0) / div; });
  return {t, lab, sub};
}
function syncPer() {
  const M = R().M;
  if (PER === 'a2' && M <= 12) PER = 'all';
  $$('.per button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.per === PER); if (b.dataset.per === 'a2') b.disabled = M <= 12; if (b.dataset.per === 'all') b.textContent = M + ' meses'; });
  const rg = $('perMesR'); rg.max = M; PERM = Math.min(PERM, M); rg.value = PERM; rg.style.setProperty('--p', (M > 1 ? (PERM - 1) / (M - 1) * 100 : 0) + '%');
  $('perMes').hidden = PER !== 'm'; $('perMesL').textContent = 'Mês ' + PERM;
}
function drawWF(anim) {
  syncPer();
  const svg = $('wf'), {W, H} = sz(svg), pt0 = perTot(), t = pt0.t;
  $('wfL').textContent = pt0.lab; $('wfK').textContent = pt0.sub;
  const wv = $('wfV'); wv.classList.toggle('neg', t.lucro < 0);
  if (anim && !RM) count(wv, t.lucro, brl, wv._c === 0 ? 1.4 : .7); else { if (wv._t) { wv._t.kill(); wv._t = null; } wv._c = t.lucro; wv.textContent = brl(t.lucro); }
  $('wfS').textContent = t.rec > 0 ? 'Margem de ' + pc(t.lucro / t.rec) + ' sobre a receita de ' + brl(t.rec) : 'Sem receita neste período';
  const items = [['Receita', t.rec, 'rec'], ['Imposto', -t.imp], ['Taxas', -(t.tx + t.com)], ['Diretos', -t.vari], ['Fixos', -t.fix], ['Mkt', -t.mk], [t.lucro >= 0 ? 'Lucro' : 'Prejuízo', t.lucro, 'end']];
  const pt = 24, pb = 30, n = items.length, bw = (W - 8) / n;
  let lvl = 0, mx = t.rec, mn = Math.min(0, t.lucro); const bars = [];
  items.forEach(([l, v, k]) => { if (k === 'rec') { bars.push({l, v, a: 0, b: v, k}); lvl = v; } else if (k === 'end') bars.push({l, v, a: 0, b: v, k}); else { bars.push({l, v, a: lvl + v, b: lvl}); lvl += v; mn = Math.min(mn, lvl); } });
  mx = Math.max(mx, 1);
  const y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
  let o = `<line x1="4" x2="${W - 4}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.2)"/>`;
  bars.forEach((b, i) => {
    const x = 4 + bw * i + bw * .14, w = bw * .72, top = y(Math.max(b.a, b.b)), bot = y(Math.min(b.a, b.b)), h = Math.max(2, bot - top);
    const fill = b.k === 'rec' ? 'url(#wfR)' : b.k === 'end' ? (b.v >= 0 ? 'url(#wfG)' : 'var(--cold)') : `rgba(255,255,255,${.12 + i * .02})`;
    o += `<rect class="wb" x="${x}" y="${top}" width="${w}" height="${h}" rx="6" fill="${fill}" data-y="${b.k === 'rec' || b.k === 'end' ? y(0) : top}"/>`;
    if (i < n - 1) { const nx = 4 + bw * (i + 1) + bw * .14, ly = y(b.k === 'rec' ? b.b : b.a); o += `<line class="wc" x1="${x + w}" x2="${nx}" y1="${ly}" y2="${ly}" stroke="rgba(255,255,255,.25)" stroke-dasharray="2 3"/>`; }
    const tv = b.k ? kf(b.v) : (b.v ? '-' + kf(-b.v) : '0');
    const ty = b.k ? (b.v >= 0 ? top - 7 : bot + 13) : bot + 13;
    o += `<text class="wt" x="${x + w / 2}" y="${ty}" text-anchor="middle" style="font-size:10px;fill:${b.k === 'end' ? (b.v >= 0 ? heat(.88) : 'var(--cold)') : '#cfd1d8'};font-weight:600">${tv}</text>`;
    o += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle" style="font-size:10px">${b.l}</text>`;
  });
  svg.innerHTML = `<defs><linearGradient id="wfG" x1="0" y1="0" x2="0" y2="1">${stops(heat, .92, .62, 4)}</linearGradient><linearGradient id="wfR" x1="0" y1="0" x2="0" y2="1">${stops(heat, .55, .25, 4)}</linearGradient></defs>` + o;
  if (anim && !RM) {
    $$('.wb', svg).forEach((el, i) => G.from(el, {scaleY: 0, svgOrigin: `0 ${el.dataset.y}`, duration: .7, ease: 'power3.out', delay: .15 + i * .12}));
    G.from($$('.wt', svg), {opacity: 0, y: 6, duration: .4, stagger: .12, delay: .5});
    G.from($$('.wc', svg), {opacity: 0, duration: .3, stagger: .12, delay: .6});
  }
}

/* ---------- barras mensais ---------- */
function drawBars(anim) {
  const svg = $('bx'), {W, H} = sz(svg), rows = R().rows, n = rows.length;
  const pl = 40, pr = 4, pt = 10, pb = 20;
  const TK = nice(Math.min(0, ...rows.map(r => r.lucro)), Math.max(1, ...rows.map(r => Math.max(r.rec, r.custo))) * 1.02, 5), mx = TK.mx, mxl = Math.max(1, ...rows.map(r => r.lucro)), mn = TK.mn;
  const y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)), bw = (W - pl - pr) / n, cx = i => pl + bw * i + bw / 2;
  let o = '';
  TK.t.forEach(v => { o += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.05)"/><text x="${pl - 7}" y="${y(v) + 4}" text-anchor="end">${kf(v)}</text>`; });
  rows.forEach((r, i) => {
    const w1 = Math.max(1.5, bw * .74), w2 = Math.max(1.5, bw * .4);
    o += `<rect class="b1" x="${cx(i) - w1 / 2}" y="${y(r.rec)}" width="${w1}" height="${Math.max(0, y(0) - y(r.rec))}" rx="${Math.min(3, w1 / 2)}" fill="rgba(255,255,255,.13)"/>`;
    const a = y(Math.max(0, r.lucro)), b = y(Math.min(0, r.lucro));
    o += `<rect class="b2" x="${cx(i) - w2 / 2}" y="${a}" width="${w2}" height="${Math.max(1, b - a)}" rx="${Math.min(2, w2 / 2)}" fill="${r.lucro < 0 ? 'var(--cold)' : heat(.4 + .55 * r.lucro / mxl)}"/>`;
  });
  o += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.25)"/>`;
  o += `<polyline class="cl" fill="none" stroke="#9a9ca6" stroke-width="2" stroke-linejoin="round" pathLength="1" points="${rows.map((r, i) => cx(i) + ',' + y(r.custo)).join(' ')}"/>`;
  const step = Math.ceil(n / 6); rows.forEach((r, i) => { if (i % step === 0 || i === n - 1) o += `<text x="${cx(i)}" y="${H - 4}" text-anchor="middle">${r.k}</text>`; });
  svg.innerHTML = o;
  if (anim && !RM) {
    G.from($$('rect', svg), {scaleY: 0, svgOrigin: `0 ${y(0)}`, duration: .6, ease: 'back.out(1.6)', stagger: {each: .6 / n}});
    G.fromTo(svg.querySelector('.cl'), {attr: {'stroke-dasharray': '1', 'stroke-dashoffset': 1}}, {attr: {'stroke-dashoffset': 0}, duration: 1.2, ease: 'power2.inOut', delay: .3});
  }
}

/* ---------- mapa de calor ---------- */
function drawHeat(anim) {
  const svg = $('hm'), W = svg.clientWidth || 320, rows = R().rows, M = rows.length, ny = Math.ceil(M / 12);
  const lw = 26, gap = 4, cs = (W - lw - gap * 11) / 12, H = ny * (cs + gap) + 16;
  svg.style.height = H + 'px';
  const mxp = Math.max(1, ...rows.map(r => r.lucro)), mxn = Math.max(1, ...rows.map(r => -r.lucro));
  let o = '';
  for (let yy = 0; yy < ny; yy++) o += `<text x="0" y="${yy * (cs + gap) + cs / 2 + 4}">A${yy + 1}</text>`;
  for (let c = 0; c < 12; c++) o += `<text x="${lw + c * (cs + gap) + cs / 2}" y="${H - 2}" text-anchor="middle">${c + 1}</text>`;
  rows.forEach((r, i) => {
    const yy = Math.floor(i / 12), c = i % 12, x = lw + c * (cs + gap), y = yy * (cs + gap);
    const f = r.lucro >= 0 ? heat(.16 + .84 * r.lucro / mxp) : cold(.85 - .85 * -r.lucro / mxn);
    o += `<rect class="hc" data-i="${i}" x="${x}" y="${y}" width="${cs}" height="${cs}" rx="${Math.min(7, cs / 4)}" fill="${f}" stroke="rgba(255,255,255,.06)"/>`;
  });
  svg.innerHTML = o;
  if (anim && !RM) G.from($$('.hc', svg), {scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(2)', stagger: {each: .018, from: 'start'}});
}
$('hm').addEventListener('click', e => {
  const c = e.target.closest('.hc'); if (!c) return; tap();
  const r = R().rows[+c.dataset.i];
  $$('.hc', $('hm')).forEach(x => x.setAttribute('stroke', 'rgba(255,255,255,.06)'));
  c.setAttribute('stroke', '#fff');
  if (!RM) G.fromTo(c, {scale: .8, transformOrigin: '50% 50%'}, {scale: 1, duration: .5, ease: 'elastic.out(1,.4)'});
  $('hmTip').innerHTML = `<span class="rm">Mês ${r.k}</span><span>Lucro<b class="${r.lucro < 0 ? 'neg' : ''}">${brl(r.lucro)}</b></span><span>Receita<b>${brl(r.rec)}</b></span><span>Clientes<b>${cliTxt(r)}</b></span><span>Custo<b>${brl(r.custo)}</b></span><span>Caixa<b class="${r.caixa < 0 ? 'neg' : ''}">${brl(r.caixa)}</b></span>`;
});

/* ---------- sensibilidade (tornado) ---------- */
function tornadoData() {
  const base = R().rows.at(-1).caixa;
  const run = fn => { const q = clone(P); fn(q); return sim(P.cen, q).rows.at(-1).caixa; };
  const D = [
    ['Preços', (q, k) => q.p.forEach(p => { p.pr *= k; if (p.st) p.st *= k; })],
    ['Vendas novas', (q, k) => q.p.forEach(p => { if (p.t === 'sub') p.nc *= k; else p.q *= k; })],
    ['Cancelamento', (q, k) => q.p.forEach(p => { if (p.t === 'sub') p.ch *= k; })],
    ['Custo direto', (q, k) => q.p.forEach(p => { p.cv *= k; })],
    ['Custos fixos', (q, k) => { q.fixo *= k; }],
    ['Marketing', (q, k) => { q.mkt *= k; }],
    ['Impostos', (q, k) => { q.tax *= k; }]
  ];
  const out = D.map(([l, fn]) => ({l, lo: run(q => fn(q, .8)), hi: run(q => fn(q, 1.2))})).filter(d => Math.abs(d.hi - d.lo) > 1);
  out.sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo));
  return {base, out};
}
function drawTornado(anim) {
  const svg = $('tor'), W = svg.clientWidth || 320, {base, out} = tornadoData();
  const rh = 36, lw = 96, H = out.length * rh + 28; svg.style.height = H + 'px';
  let mn = base, mx = base; out.forEach(d => { mn = Math.min(mn, d.lo, d.hi); mx = Math.max(mx, d.lo, d.hi); });
  const pad = (mx - mn || 1) * .18; mn -= pad; mx += pad;
  const x = v => lw + (W - lw - 4) * (v - mn) / (mx - mn);
  let o = `<line x1="${x(base)}" x2="${x(base)}" y1="0" y2="${H - 20}" stroke="rgba(255,255,255,.4)" stroke-dasharray="3 3"/><text x="${x(base)}" y="${H - 4}" text-anchor="middle" style="fill:#fff">hoje ${kf(base)}</text>`;
  out.forEach((d, i) => {
    const y = i * rh + 6, h = rh - 14;
    o += `<text x="0" y="${y + h / 2 + 4}" style="fill:#cfd1d8;font-size:12px">${d.l}</text>`;
    [[d.lo, 'rgba(255,255,255,.28)'], [d.hi, 'url(#gAcc)']].forEach(([v, f]) => {
      const a = Math.min(x(v), x(base)), w = Math.max(2, Math.abs(x(v) - x(base)));
      o += `<rect class="tb" x="${a}" y="${y}" width="${w}" height="${h}" rx="5" fill="${f}" data-o="${x(base)}"/>`;
      const right = v >= base; o += `<text class="tt" x="${right ? a + w + 4 : a - 4}" y="${y + h / 2 + 4}" text-anchor="${right ? 'start' : 'end'}" style="font-size:10.5px">${kf(v)}</text>`;
    });
  });
  svg.innerHTML = o;
  if (anim && !RM) {
    $$('.tb', svg).forEach((el, i) => G.from(el, {scaleX: 0, svgOrigin: `${el.dataset.o} 0`, duration: .8, ease: 'expo.out', delay: .1 + Math.floor(i / 2) * .08}));
    G.from($$('.tt', svg), {opacity: 0, duration: .4, delay: .6, stagger: .03});
  }
}

/* ---------- por produto ---------- */
function drawProds(anim) {
  const r = R(), mx = Math.max(1, ...r.st.map(s => s.rev));
  $('pb').innerHTML = P.p.length ? P.p.map((p, j) => {
    const s = r.st[j], cw = Math.max(0, s.cont) / mx * 100;
    return `<div class="pr"><div class="h"><b>${esc(p.n)}</b><span>${p.t === 'sub' ? n1(s.end) + ' clientes no fim' : n1(s.end) + ' vendas/mês no fim'}</span></div>
    <div class="tr"><i class="r" style="width:${s.rev / mx * 100}%"></i><i class="c ${s.cont < 0 ? 'n' : ''}" style="width:${s.cont < 0 ? Math.min(100, -s.cont / mx * 100) : cw}%"></i></div>
    <div class="f"><span>Receita ${brl(s.rev)}</span><span>Contribuição <b class="${s.cont < 0 ? 'neg' : ''}" style="color:${s.cont < 0 ? '' : heat(.86)}">${brl(s.cont)}</b> · ${s.rev ? pc(s.cont / s.rev) : '–'}</span></div></div>`;
  }).join('') : '<p class="empty">Nenhum produto ainda.</p>';
  if (anim && !RM) G.from($$('#pb .tr i'), {width: 0, duration: 1, ease: 'power3.out', stagger: .08, delay: .1});
}

/* ---------- indicadores ---------- */
const spark = (a, c, id) => { if (c === 'heat') return sparkH(a, id);
  const mx = Math.max(...a), mn = Math.min(...a), d = mx - mn || 1, n = a.length;
  const pts = a.map((v, i) => [(i / (n - 1 || 1) * 100), (28 - (v - mn) / d * 26)]);
  const line = pts.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sp${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#sp${id})" points="0,30 ${line} 100,30"/><polyline class="spl" pathLength="1" fill="none" stroke="${c}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${line}"/></svg>`;
};
function sparkH(a, id) {
  const mx = Math.max(...a), mn = Math.min(...a), d = mx - mn || 1, n = a.length;
  const line = a.map((v, i) => (i / (n - 1 || 1) * 100).toFixed(2) + ',' + (28 - (v - mn) / d * 26).toFixed(2)).join(' ');
  return `<svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sl${id}" x1="0" y1="0" x2="1" y2="0">${stops(heat, .3, .92, 5)}</linearGradient><linearGradient id="sp${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${heat(.75)}" stop-opacity=".3"/><stop offset="1" stop-color="${heat(.4)}" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#sp${id})" points="0,30 ${line} 100,30"/><polyline class="spl" pathLength="1" fill="none" stroke="url(#sl${id})" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${line}"/></svg>`;
}
function drawKpis(anim) {
  const r = R(), L = r.rows.at(-1), rows = r.rows, hasSub = P.p.some(p => p.t === 'sub');
  const subs = P.p.map((p, j) => ({p, s: r.st[j]})).filter(o => o.p.t === 'sub');
  const endCli = subs.reduce((a, o) => a + o.s.end, 0);
  let ltv = null;
  if (endCli > 0) ltv = subs.reduce((a, o) => { const ch = (+o.p.ch || 0) * r.f.c / 100, c = o.p.pr * (1 - ((P.tax || 0) + (P.pay || 0)) / 100) - o.p.cv;
    return a + (ch > 0 ? c / ch + +o.p.st * (1 - ((P.tax || 0) + (P.pay || 0) + (P.com || 0)) / 100) : c * r.M) * o.s.end; }, 0) / endCli;
  const cac = r.tot.nw > 0 ? (r.tot.mk + r.tot.com) / r.tot.nw : null;
  const roi = P.inv > 0 ? r.tot.lucro / P.inv : null;
  const K = [
    ['Lucro total no período', brl(r.tot.lucro), 'Receita total ' + kb(r.tot.rec), rows.map(w => w.lucro)],
    ['Retorno do investimento', roi == null ? 'sem investimento' : pc(roi), roi == null ? 'Investimento em zero' : 'Lucro ÷ ' + kb(P.inv), r.cx],
    hasSub ? ['Clientes ativos', n1(L.cli), 'Novos no último mês ' + n1(L.nw - L.un), rows.map(w => w.cli)] : ['Vendas no mês ' + r.M, n1(L.un), 'Somando os produtos', rows.map(w => w.un)],
    ['Receita recorrente/ano', brl(L.rRec * 12), 'Mensalidades × 12', rows.map(w => w.rRec)],
    ['Valor de um cliente (LTV)', ltv == null ? '–' : brl(ltv), ltv == null ? 'Sem assinaturas' : 'Contribuição até cancelar', null],
    ['Custo pra conquistar (CAC)', cac == null ? '–' : brl(cac), cac == null ? 'Sem vendas novas' : ltv != null && cac > 0 ? `LTV é ${n1(ltv / cac)}× o CAC (bom acima de 3×)` : 'Marketing e comissão ÷ vendas novas', null]
  ];
  $('kpis').innerHTML = K.map((k, i) => `<div class="kpi"><div class="k">${k[0]}</div><div class="v ${/^-/.test(k[1]) ? 'neg' : ''}">${k[1]}</div><div class="s">${k[2]}</div>${k[3] ? spark(k[3], i === 1 ? '#9a9ca6' : 'heat', i) : ''}</div>`).join('');
  if (anim && !RM) $$('#kpis .spl').forEach((el, i) => G.fromTo(el, {attr: {'stroke-dasharray': 1, 'stroke-dashoffset': 1}}, {attr: {'stroke-dashoffset': 0}, duration: 1.1, ease: 'power2.inOut', delay: .2 + i * .1}));
}
function drawTable() {
  if ($('tw').hidden) return;
  $('t').innerHTML = '<thead><tr><th>Mês</th><th>Clientes</th><th>Receita</th><th>Custos</th><th>Lucro</th><th>Caixa</th></tr></thead><tbody>' +
    R().rows.map(r => `<tr><td>${r.k}</td><td>${n1(r.cli)}</td><td>${brl(r.rec)}</td><td>${brl(r.custo)}</td><td class="${r.lucro < 0 ? 'neg' : 'pos'}">${brl(r.lucro)}</td><td class="${r.caixa < 0 ? 'neg' : ''}">${brl(r.caixa)}</td></tr>`).join('') + '</tbody>';
}
$('tgT').onclick = () => { tap(); const w = $('tw'), o = w.hidden; w.hidden = !o; $('tgT').setAttribute('aria-expanded', o); if (o) { drawTable(); if (!RM) G.from(w, {height: 0, opacity: 0, duration: .45, ease: 'power3.out', clearProps: 'height'}); } };

/* ---------- sócios ---------- */
function drawSocios(anim) {
  const r = R(), L = r.rows.at(-1), pool = Math.max(0, L.caixa), lm = Math.max(0, L.lucro);
  const tot = P.s.reduce((a, s) => a + (+s.p || 0), 0);
  const svg = $('donut'), {W, H} = sz(svg), cx = W / 2, cy = H / 2, rr = Math.min(W, H) / 2 - 18;
  let o = `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="26"/>`;
  let acc = 0; const den = Math.max(100, tot), gapP = P.s.length > 1 ? .8 : 0;
  P.s.forEach((s, i) => { const v = (+s.p || 0) / den * 100; if (v <= 0) return;
    o += `<circle class="ds" cx="${cx}" cy="${cy}" r="${rr}" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="26" pathLength="100" stroke-dasharray="${Math.max(.1, v - gapP)} 100" stroke-dashoffset="${-acc}" transform="rotate(-90 ${cx} ${cy})" data-v="${Math.max(.1, v - gapP)}" stroke-linecap="butt"/>`;
    acc += v; });
  o += `<circle cx="${cx}" cy="${cy}" r="${rr - 22}" fill="none" stroke="rgba(255,255,255,.05)"/>`;
  svg.innerHTML = o;
  count($('dT'), pool, brl, anim ? 1 : .35);
  setTxt($('dS'), `caixa no fim de ${r.M} meses`);
  if (anim && !RM) $$('.ds', svg).forEach((el, i) => G.fromTo(el, {attr: {'stroke-dasharray': '0 100'}}, {attr: {'stroke-dasharray': el.dataset.v + ' 100'}, duration: .9, ease: 'power3.inOut', delay: .15 + i * .25}));
  $('sl').innerHTML = (P.s.length ? P.s.map((s, i) => { const q = (+s.p || 0) / 100;
    return `<div class="card sc"><i class="sw" style="background:${PAL[i % PAL.length]}"></i><span class="n">${esc(s.n || 'Sócio')}</span><span class="p">${n1(s.p)}%</span>
    <span class="v">${pool > 0 ? brl(pool * q) + ' do caixa · ' + brl(lm * q) + '/mês no fim' : 'Ainda não sobra caixa para dividir'}</span>
    <div class="bar"><i style="width:${(+s.p || 0) / Math.max(100, tot) * 100}%;background:${PAL[i % PAL.length]}"></i></div></div>`; }).join('') : '<p class="empty">Nenhum sócio. Adicione em Montar.</p>') +
    (P.s.length && Math.abs(tot - 100) > .01 ? `<p class="warn">As participações somam ${n1(tot)}%. Ajuste para 100% em Montar.</p>` : '');
  if (anim && !RM) G.from($$('#sl .bar i'), {width: 0, duration: 1, ease: 'power3.out', stagger: .1, delay: .3});
}

/* ---------- ideias ---------- */
function ideaFinal(Q) { const s = sim(Q.cen || 'real', Q); return {s, L: s.rows.at(-1)}; }
function drawIdeas(anim) {
  if (document.activeElement !== $('nome')) $('nome').value = P.nome || '';
  const names = Object.keys(ideas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  $('il').innerHTML = names.length ? names.map((n, i) => { const {s, L} = ideaFinal(ideas[n]);
    return `<div class="card ic ${n === P.nome ? 'cur' : ''}"><span class="n">${esc(n)}</span><span class="v ${L.caixa < 0 ? 'neg' : ''}" style="${L.caixa < 0 ? '' : 'color:#fff'}">${kb(L.caixa)}</span>
    <span class="m">${s.M} meses · volta ${mesC(s.pb)}</span><span class="m" style="text-align:right">lucro/mês ${kb(L.lucro)}</span>
    ${spark(s.cx, PAL[i % PAL.length], 'i' + i)}<div class="a"><button type="button" data-open="${esc(n)}">Abrir</button><button type="button" data-del="${esc(n)}">Excluir</button></div></div>`; }).join('')
    : '<div class="card empty">Nenhuma ideia salva ainda. Dê um nome e toque em Salvar.</div>';
  // comparação
  const list = names.map(n => ({n, Q: ideas[n]}));
  if (!ideas[P.nome]) list.unshift({n: (P.nome || 'Ideia atual') + ' (atual)', Q: P});
  const card = $('cmpCard');
  if (list.length < 2) { card.style.display = 'none'; }
  else {
    card.style.display = '';
    const svg = $('cmp'), {W, H} = sz(svg), series = list.map(o => sim(o.Q.cen || 'real', o.Q).cx);
    const n = Math.max(...series.map(a => a.length)), pl = 40, pr = 6, pt = 10, pb = 18;
    const TK = nice(Math.min(0, ...series.flat()), Math.max(0, ...series.flat()) * 1.03, 4), mx = TK.mx, mn = TK.mn;
    const x = i => pl + (W - pl - pr) * i / (n - 1), y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
    let o = '';
    TK.t.forEach(v => { o += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="rgba(255,255,255,.05)"/><text x="${pl - 7}" y="${y(v) + 4}" text-anchor="end">${kf(v)}</text>`; });
    o += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="rgba(255,255,255,.25)" stroke-dasharray="3 4"/>`;
    series.forEach((a, i) => { o += `<polyline class="cmpl" pathLength="1" fill="none" stroke="${PAL[i % PAL.length]}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${a.map((v, k) => x(k) + ',' + y(v)).join(' ')}"/><circle cx="${x(a.length - 1)}" cy="${y(a.at(-1))}" r="4" fill="${PAL[i % PAL.length]}" class="cmpd"/>`; });
    const step = Math.ceil(n / 6); for (let i = step; i < n; i += step) o += `<text x="${x(i)}" y="${H - 3}" text-anchor="middle">m${i}</text>`;
    svg.innerHTML = o;
    $('cmpL').innerHTML = list.map((o2, i) => `<span><i style="background:${PAL[i % PAL.length]}"></i>${esc(o2.n)}</span>`).join('');
    if (anim && !RM) { $$('.cmpl', svg).forEach((el, i) => G.fromTo(el, {attr: {'stroke-dasharray': 1, 'stroke-dashoffset': 1}}, {attr: {'stroke-dashoffset': 0}, duration: 1.3, ease: 'power2.inOut', delay: i * .15}));
      G.from($$('.cmpd', svg), {scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(3)', delay: 1.2, stagger: .1}); }
  }
  if (anim && !RM) $$('#il .spl').forEach((el, i) => G.fromTo(el, {attr: {'stroke-dasharray': 1, 'stroke-dashoffset': 1}}, {attr: {'stroke-dashoffset': 0}, duration: 1, ease: 'power2.inOut', delay: .2 + i * .08}));
}
$('tpl').innerHTML = Object.entries(PRE).map(([k, v]) => `<button type="button" data-tpl="${k}"><i>${v.ic}</i><div><b>${esc(v.nome)}</b><span>${esc(v.d)}</span></div></button>`).join('');
$('tpl').addEventListener('click', e => { const b = e.target.closest('[data-tpl]'); if (!b) return; tap(); const old = clone(P); P = clone(PRE[b.dataset.tpl]); delete P.ic; delete P.d; afterLoad(); toast('Modelo aberto', 'Desfazer', () => { P = old; afterLoad(); }); go('painel'); });
$('il').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), d = e.target.closest('[data-del]');
  if (o) { tap(); P = clone(ideas[o.dataset.open]); if (!P.s) P.s = [{n:'Você',p:100}]; afterLoad(); go('painel'); }
  if (d) { tap(); const n = d.dataset.del, bak = ideas[n]; delete ideas[n]; store(); drawIdeas(false); toast('Ideia excluída', 'Desfazer', () => { ideas[n] = bak; store(); drawIdeas(false); }); }
});
$('nome').addEventListener('input', () => { P.nome = $('nome').value; store(); setTxt($('pIdea'), P.nome || 'Ideia sem nome'); });
$('salvar').onclick = () => { tap(); const n = (P.nome || '').trim() || 'Ideia sem nome'; P.nome = n; ideas[n] = clone(P); store(); drawIdeas(true); setTxt($('pIdea'), n); toast('Ideia salva'); };
$('dup').onclick = () => { tap(); let b = ((P.nome || 'Ideia').trim()) + ' (nova)', n = b, i = 2; while (ideas[n]) n = b.replace(/\)$/, ' ' + i++ + ')'); P.nome = n; ideas[n] = clone(P); store(); drawIdeas(true); setTxt($('pIdea'), n); toast('Salva como “' + n + '”'); };
$('reset').onclick = () => { tap(); const old = clone(P); P = clone(PRE.saas); delete P.ic; delete P.d; afterLoad(); toast('Exemplo restaurado', 'Desfazer', () => { P = old; afterLoad(); }); };
$('share').onclick = () => { tap(); const r = R(), L = r.rows.at(-1);
  const t = [`${P.nome || 'Ideia'} (cenário ${({pes:'pessimista', real:'realista', oti:'otimista'})[P.cen]}, ${r.M} meses)`,
    ...P.p.map(p => p.t === 'sub' ? `- ${p.n}: ${brl(p.pr)}/mês, implantação ${brl(p.st)}, ${n1(p.nc)} novos/mês, cancelamento ${n1(p.ch)}%` : `- ${p.n}: ${brl(p.pr)}, ${n1(p.q)} vendas/mês, custo ${brl(p.cv)}`),
    `Investimento: ${brl(P.inv)} | Custos fixos: ${brl(P.fixo)}/mês | Marketing: ${brl(P.mkt)}/mês | Impostos ${n1(P.tax)}%`,
    `Receita no mês ${r.M}: ${brl(L.rec)} | Lucro no mês: ${brl(L.lucro)} | Margem: ${L.rec ? pc(L.lucro / L.rec) : '–'}`,
    `Caixa final: ${brl(L.caixa)} | Capital necessário: ${brl(-r.minC)}`,
    `Lucro positivo: ${mes(r.be, r.M)} | Investimento volta: ${mes(r.pb, r.M)}`,
    ...P.s.map(s => `${s.n} (${n1(s.p)}%): ${brl(Math.max(0, L.caixa) * s.p / 100)}`), '', 'Feito no ViniSim'].join('\n');
  try { if (window.Android && Android.share) { Android.share(t); return; } } catch (e) {}
  if (navigator.share) { navigator.share({text: t}).catch(() => {}); return; }
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Resumo copiado'), () => toast('Não deu para copiar'));
};

/* ---------- montar ---------- */
const ctrl = (path, l, mn, mx, st, u, v) => `<div class="ctrl"><label for="n_${path}">${esc(l)}</label><div class="nb">${u === 'R$' ? '<span>R$</span>' : ''}<input id="n_${path}" data-path="${path}" type="number" inputmode="decimal" min="${mn}" step="${st}" value="${v}">${u === '%' ? '<span>%</span>' : ''}</div><input type="range" id="r_${path}" data-path="${path}" min="${mn}" max="${Math.max(mx, v)}" step="${st}" value="${v}" aria-label="${esc(l)}"></div>`;
const setP = (p, v) => { const a = p.split('.'); if (a[0] === 'g') P[a[1]] = v; else P.p[a[1]][a[2]] = v; };
const fill = r => r.style.setProperty('--p', ((+r.value - +r.min) / (+r.max - +r.min || 1) * 100) + '%');
function renderProds() {
  $('prods').innerHTML = P.p.map((p, i) => `<div class="prod"><div class="ph"><span class="tag ${p.t === 'sub' ? 'sub' : ''}">${p.t === 'sub' ? 'Assinatura' : 'Avulso'}</span><input data-name="${i}" value="${esc(p.n)}" aria-label="Nome do produto" maxlength="40"><button type="button" class="x" data-pdel="${i}" aria-label="Remover ${esc(p.n)}">×</button></div>${(p.t === 'sub' ? SUBF : ONEF).map(f => ctrl(`p.${i}.${f[0]}`, f[1], f[2], f[3], f[4], f[5], p[f[0]] ?? 0)).join('')}</div>`).join('') || '<p class="note">Nenhum produto ainda. Adicione um plano ou produto.</p>';
  $$('#prods input[type=range]').forEach(fill);
}
function renderG() { for (const k in GF) { $(k).innerHTML = GF[k].map(f => ctrl('g.' + f[0], f[1], f[2], f[3], f[4], f[5], P[f[0]] ?? 0)).join(''); $$(`#${k} input[type=range]`).forEach(fill); } }
function renderSoc() {
  $('socs').innerHTML = P.s.map((s, i) => `<div class="prod"><div class="ph"><i style="width:12px;height:12px;border-radius:4px;background:${PAL[i % PAL.length]};flex:none"></i><input data-sn="${i}" value="${esc(s.n)}" aria-label="Nome do sócio" maxlength="40"><button type="button" class="x" data-sdel="${i}" aria-label="Remover ${esc(s.n)}">×</button></div><div class="ctrl"><label for="n_s${i}">Participação</label><div class="nb"><input id="n_s${i}" data-sp="${i}" type="number" inputmode="decimal" min="0" max="100" step="1" value="${s.p}"><span>%</span></div><input type="range" id="r_s${i}" data-sp="${i}" min="0" max="100" step="1" value="${s.p}" aria-label="Participação de ${esc(s.n)}"></div></div>`).join('');
  $$('#socs input[type=range]').forEach(fill); socWarn();
}
function socWarn() { const t = P.s.reduce((a, s) => a + (+s.p || 0), 0); $('sw').innerHTML = P.s.length && Math.abs(t - 100) > .01 ? `<p class="warn">As participações somam ${n1(t)}%. Ajuste para 100%.</p>` : ''; }
function renderMontar() { renderProds(); renderG(); renderSoc(); }
let raf = 0; const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => calc()); };
$('ctl').addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.path) { let v = parseFloat(t.value); if (isNaN(v)) v = 0; v = Math.max(+t.min || 0, v); setP(d.path, v);
    const o = t.type === 'range' ? $('n_' + d.path) : $('r_' + d.path);
    if (t.type === 'range') o.value = v; else { if (v > +o.max) o.max = v; o.value = v; }
    fill(t.type === 'range' ? t : o); later(); }
  else if (d.sp != null) { const v = Math.min(100, Math.max(0, parseFloat(t.value) || 0)); P.s[d.sp].p = v; const o = t.type === 'range' ? $('n_s' + d.sp) : $('r_s' + d.sp); o.value = v; fill(t.type === 'range' ? t : o); socWarn(); later(); }
  else if (d.name != null) { P.p[d.name].n = t.value; later(); }
  else if (d.sn != null) { P.s[d.sn].n = t.value; later(); }
});
let lastTick = 0;
$('ctl').addEventListener('input', e => { if (e.target.type === 'range') { const now = performance.now(); if (now - lastTick > 70) { lastTick = now; tap(); } } });
$('ctl').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.pdel != null) { tap(); const i = +d.pdel, bak = clone(P.p[i]); const el = b.closest('.prod');
    const done = () => { P.p.splice(i, 1); renderProds(); calc(); toast('Produto removido', 'Desfazer', () => { P.p.splice(i, 0, bak); renderProds(); calc(); }); };
    RM ? done() : G.to(el, {height: 0, opacity: 0, marginTop: 0, paddingTop: 0, paddingBottom: 0, duration: .35, ease: 'power2.in', onComplete: done}); }
  else if (d.sdel != null) { tap(); const i = +d.sdel; P.s.splice(i, 1); renderSoc(); calc(); }
});
const addProd = t => { tap(); P.p.push(clone(NEWP[t])); renderProds(); calc(); const el = $('prods').lastElementChild; if (!RM && el) G.from(el, {y: 20, opacity: 0, scale: .96, duration: .5, ease: 'back.out(1.6)'}); };
$('addSub').onclick = () => addProd('sub');
$('addOne').onclick = () => addProd('one');
$('addSoc').onclick = () => { tap(); const r = Math.max(0, 100 - P.s.reduce((a, s) => a + (+s.p || 0), 0)); P.s.push({n: 'Sócio ' + (P.s.length + 1), p: r}); renderSoc(); calc(); };
$('goSoc').onclick = () => { tap(); go('montar'); setTimeout(() => { const s = $('s-montar'); s.scrollTo({top: $('cardSoc').offsetTop - 80, behavior: 'smooth'}); }, 350); };

function updateLive() {
  const r = R(), L = r.rows.at(-1);
  count($('lC'), L.caixa, kb, .35); $('lC').classList.toggle('neg', L.caixa < 0);
  count($('lL'), L.lucro, kb, .35); $('lL').classList.toggle('neg', L.lucro < 0);
  setTxt($('lP'), mesC(r.pb));
}

/* ---------- painel ---------- */
function drawPainel(anim) {
  const r = R(), L = r.rows.at(-1), M = r.M;
  setTxt($('pIdea'), P.nome || 'Ideia sem nome');
  count($('heroV'), L.caixa, brl, anim ? 1.4 : .45); $('heroV').classList.toggle('neg', L.caixa < 0);
  const parts = [];
  if (P.inv > 0) parts.push(`começa com ${brl(P.inv)} investidos`);
  if (-r.minC > 0 && r.mi > 0) parts.push(`o caixa desce até ${brl(r.minC)} no mês ${r.mi}`);
  parts.push(r.pb == null ? `o dinheiro não volta em ${M} meses` : r.pb === 0 ? 'o caixa nunca fica negativo' : `o dinheiro volta no mês ${r.pb}`);
  const fr = parts.join(', '); $('heroS').textContent = fr.charAt(0).toUpperCase() + fr.slice(1) + `. Pessimista ${kb(S.pes.rows.at(-1).caixa)}, otimista ${kb(S.oti.rows.at(-1).caixa)}.`;
  count($('pL'), L.lucro, brl, anim ? 1 : .35); $('pL').classList.toggle('neg', L.lucro < 0);
  count($('pR'), L.rec, brl, anim ? 1 : .35);
  count($('pC'), L.custo, brl, anim ? 1 : .35);
  count($('pA'), L.rRec * 12, kb, anim ? 1 : .35);
  setTxt($('c1'), mesC(r.be)); setTxt($('c2'), mesC(r.pb)); count($('c3'), -r.minC, brl, anim ? 1 : .35);
  const hasSub = P.p.some(p => p.t === 'sub');
  setTxt($('c4k'), hasSub ? 'Clientes ativos no fim' : 'Vendas por mês no fim'); count($('c4'), hasSub ? L.cli : L.un, n0, anim ? 1 : .35);
  drawCash(anim); drawGauge(anim);
}

/* ---------- cenários ---------- */
function setSeg(anim) {
  $$('.seg').forEach(sg => {
    const bs = $$('button', sg), i = bs.findIndex(b => b.dataset.c === P.cen);
    bs.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    const th = sg.querySelector('.thumb'), w = bs[0].offsetWidth;
    if (anim && !RM) G.to(th, {x: i * w, duration: .55, ease: 'elastic.out(1,.7)'}); else G.set(th, {x: i * w});
  });
}
$$('.seg').forEach(sg => sg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.c === P.cen) return; tap(); P.cen = b.dataset.c; setSeg(true); calc(true); }));

/* ---------- ciclo ---------- */
const RENDER = {painel: drawPainel, montar: () => updateLive(), lucro: a => { drawWF(a); drawBars(a); drawHeat(a); drawTornado(a); drawProds(a); drawKpis(a); drawTable(); $$('#s-lucro .mM').forEach(e => e.textContent = R().M); },
  socios: drawSocios, ideias: drawIdeas};
let dirty = new Set();
function calc(anim = false) {
  S = {pes: sim('pes'), real: sim('real'), oti: sim('oti')};
  $$('.mM').forEach(e => e.textContent = S.real.M);
  store(); updateLive(); drawCens();
  dirty = new Set(Object.keys(RENDER));
  if (cur !== 'montar') { RENDER[cur](anim); dirty.delete(cur); }
}
function afterLoad() { if (!P.s) P.s = [{n: 'Você', p: 100}]; if (!FX[P.cen]) P.cen = 'real'; renderMontar(); setSeg(false); $('nome').value = P.nome || ''; calc(false); }

/* ---------- clientes em cada cenário ---------- */
function cenCli(k) {
  const r = S[k], M = r.M, f = r.f; let novos = 0, vend = 0, cAt = 0, cW = 0;
  P.p.forEach((p, j) => { const s = r.st[j];
    if (p.t === 'sub') { novos += s.newc / M; cAt += s.end; cW += Math.min(100, (+p.ch || 0) * f.c) * Math.max(s.end, 1e-6); }
    else vend += s.newc / M; });
  const nSub = P.p.filter(p => p.t === 'sub').length, ch = cAt > 0 ? cW / Math.max(cAt, 1e-6) : nSub ? P.p.filter(p => p.t === 'sub').reduce((a, p) => a + Math.min(100, (+p.ch || 0) * f.c), 0) / nSub : 0;
  return {fim: cAt, novos, vend, ch, sub: nSub > 0, one: P.p.some(p => p.t === 'one')};
}
function drawCens() {
  if (!S) return;
  const d = {pes: cenCli('pes'), real: cenCli('real'), oti: cenCli('oti')}, base = d.real;
  const n1c = v => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
  const cls = (v, b, inv) => Math.abs(v - b) < 1e-9 ? '' : ((v > b) !== !!inv ? 'up' : 'dn');
  const html = ['pes', 'real', 'oti'].map(k => { const x = d[k];
    const main = x.sub ? `${n0(x.fim)}</span><span class="cl">clientes no fim` : `${n0(x.vend)}</span><span class="cl">vendas por mês`;
    const l1 = x.sub ? `<i>Novos/mês</i><b class="${cls(x.novos, base.novos)}">+${n1c(x.novos)}</b>` : `<i>Vendas</i><b>× ${n1c(S[k].f.g)}</b>`;
    const l2 = x.sub ? `<i>Cancel./mês</i><b class="${cls(x.ch, base.ch, true)}">${n1c(x.ch)}%</b>` : '';
    const l3 = x.sub && x.one ? `<i>Vendas/mês</i><b>${n0(x.vend)}</b>` : '';
    return `<button type="button" data-c="${k}" aria-pressed="${k === P.cen}"><span class="cn">${CEN[k]}</span><span class="cv">${main}</span><span class="cs">${l1}</span>${l2 ? `<span class="cs">${l2}</span>` : ''}${l3 ? `<span class="cs">${l3}</span>` : ''}</button>`; }).join('');
$$('.cens').forEach(el => { el.innerHTML = html; });
}
document.addEventListener('click', e => { const b = e.target.closest('.cens button'); if (!b || b.dataset.c === P.cen) return; tap(); P.cen = b.dataset.c; setSeg(true); calc(true); });

/* ---------- navegação ---------- */
const ORDER = ['painel', 'montar', 'lucro', 'socios', 'ideias'];
function moveLens(name, anim) {
  const b = $('dock').querySelector(`[data-go="${name}"]`), lens = $('lens');
  $$('#dock button').forEach(x => x.toggleAttribute('aria-current', x === b)); b.setAttribute('aria-current', 'page');
  const vert = matchMedia('(min-width:1100px)').matches;
  const x = vert ? 0 : b.offsetLeft + b.offsetWidth / 2 - lens.offsetWidth / 2, y = vert ? b.offsetTop + b.offsetHeight / 2 - lens.offsetHeight / 2 : 0;
  if (!anim || RM) { G.set(lens, {x, y}); return; }
  G.timeline().to(lens, {x, y, duration: .7, ease: 'elastic.out(1,.72)'}, 0)
    .to(lens, {scaleX: 1.35, scaleY: .82, duration: .16, ease: 'power2.out'}, 0)
    .to(lens, {scaleX: 1, scaleY: 1, duration: .6, ease: 'elastic.out(1.2,.4)'}, .16);
  G.fromTo(b.querySelector('svg'), {y: 0}, {y: -4, duration: .18, yoyo: true, repeat: 1, ease: 'power2.out'});
}
function go(name, first) {
  if (name === cur && !first) { $('s-' + name).scrollTo({top: 0, behavior: 'smooth'}); return; }
  const a = $('s-' + cur), b = $('s-' + name), dir = ORDER.indexOf(name) >= ORDER.indexOf(cur) ? 1 : -1;
  const prev = cur; cur = name; moveLens(name, !first);
  if (!first && a !== b) G.to(a, {autoAlpha: 0, x: -dir * 28, duration: .25, ease: 'power2.in'});
  if (name === 'montar') updateLive();
  if (name === 'lucro' && !RM) { const wv = $('wfV'); if (wv._t) { wv._t.kill(); wv._t = null; } wv._c = 0; wv.textContent = brl(0); }
  G.set(b, {x: 0}); RENDER[name](true); dirty.delete(name);
  if (RM) { G.set(b, {autoAlpha: 1}); return; }
  G.fromTo(b, {autoAlpha: 0, x: first ? 0 : dir * 36}, {autoAlpha: 1, x: 0, duration: .5, ease: 'power3.out', delay: first || prev === name ? 0 : .12});
  G.from($$(':scope > .card, :scope > .chips > .chip, :scope > .kpis > .kpi, :scope > .top, :scope > .ttl, :scope > .seg, :scope > .live, #ctl > .card, #il > .card, #sl > .card, .tpl > button', b),
    {y: 28, opacity: 0, duration: .7, ease: 'power3.out', stagger: .05, delay: first ? .05 : .15, clearProps: 'transform,opacity'});
}
$('dock').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; tap(); go(b.dataset.go); });
document.addEventListener('click', e => { const b = e.target.closest('main [data-go]'); if (!b) return; tap(); go(b.dataset.go); });
window.viniBack = () => { if (closeReport()) return true; if (cur !== 'painel') { go('painel'); return true; } return false; };

/* ---------- relatório de previsão ---------- */
function rCash(W = 760, H = 250, id = 'p') {
  const pl = W < 500 ? 50 : 52, pr = 14, pt = 14, pb = 24, sc = ['pes', 'real', 'oti'], n = S.real.cx.length;
  const all = sc.flatMap(k => S[k].cx), TK = nice(Math.min(0, ...all), Math.max(0, ...all) * 1.03, 5), mx = TK.mx, mn = TK.mn;
  const x = i => pl + (W - pl - pr) * i / (n - 1), y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn));
  const col = {pes: cold(.45), real: heat(.5), oti: heat(.74)};
  let o = `<defs><linearGradient id="rcA${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y(mx)}" x2="0" y2="${y(0)}"><stop offset="0" stop-color="${heat(.7)}" stop-opacity=".28"/><stop offset="1" stop-color="${heat(.5)}" stop-opacity="0"/></linearGradient></defs>`;
  TK.t.forEach(v => { o += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#eeeff2"/><text x="${pl - 8}" y="${y(v) + 3.5}" text-anchor="end">${kf(v)}</text>`; });
  o += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="#b9bcc5" stroke-dasharray="3 3"/>`;
  const R0 = S[P.cen].cx;
  o += `<path fill="url(#rcA${id})" d="M${x(0)},${y(0)} ${R0.map((v, i) => 'L' + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')} L${x(n - 1)},${y(0)}Z"/>`;
  sc.forEach(k => { o += `<polyline fill="none" stroke="${col[k]}" stroke-width="${k === P.cen ? 2.8 : 1.6}" ${k === P.cen ? '' : 'stroke-dasharray="5 4"'} stroke-linejoin="round" points="${S[k].cx.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/>`; });
  const r = S[P.cen]; if (r.pb) o += `<circle cx="${x(r.pb)}" cy="${y(R0[r.pb])}" r="4.5" fill="#fff" stroke="${heat(.6)}" stroke-width="2.2"/><text x="${x(r.pb)}" y="${y(R0[r.pb]) - 9}" text-anchor="middle" style="fill:#1d1e22;font-weight:600">volta no mês ${r.pb}</text>`;
  const step = Math.ceil(n / (W < 500 ? 6 : 12)); for (let i = 0; i < n; i += step) o += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${i ? i : '0'}</text>`;
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Caixa acumulado nos três cenários">${o}</svg>
  <div class="lg">${sc.map(k => `<span><i style="background:${col[k]}"></i>${CEN[k]}${k === P.cen ? ' (este relatório)' : ''}</span>`).join('')}</div>`;
}
function rBars(W = 760, H = 230) {
  const rows = R().rows, n = rows.length, pl = W < 500 ? 40 : 52, pr = 10, pt = 10, pb = 22;
  const TK = nice(Math.min(0, ...rows.map(r => r.lucro)), Math.max(1, ...rows.map(r => Math.max(r.rec, r.custo))) * 1.02, 5), mx = TK.mx, mn = TK.mn, mxl = Math.max(1, ...rows.map(r => r.lucro));
  const y = v => pt + (H - pt - pb) * (1 - (v - mn) / (mx - mn)), bw = (W - pl - pr) / n, cx = i => pl + bw * i + bw / 2;
  let o = '';
  TK.t.forEach(v => { o += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#eeeff2"/><text x="${pl - 8}" y="${y(v) + 3.5}" text-anchor="end">${kf(v)}</text>`; });
  rows.forEach((r, i) => { const w1 = bw * .74, w2 = bw * .4;
    o += `<rect x="${cx(i) - w1 / 2}" y="${y(r.rec)}" width="${w1}" height="${Math.max(0, y(0) - y(r.rec))}" rx="1.5" fill="#dcdde2"/>`;
    const a = y(Math.max(0, r.lucro)), b = y(Math.min(0, r.lucro));
    o += `<rect x="${cx(i) - w2 / 2}" y="${a}" width="${w2}" height="${Math.max(1, b - a)}" rx="1" fill="${r.lucro < 0 ? cold(.45) : heat(.4 + .55 * r.lucro / mxl)}"/>`; });
  o += `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" stroke="#9a9ca6"/>`;
  o += `<polyline fill="none" stroke="#4a4c55" stroke-width="1.6" stroke-linejoin="round" points="${rows.map((r, i) => cx(i).toFixed(1) + ',' + y(r.custo).toFixed(1)).join(' ')}"/>`;
  const step = Math.ceil(n / (W < 500 ? 6 : 12)); rows.forEach((r, i) => { if (i % step === 0 || (i === n - 1 && W >= 500)) o += `<text x="${cx(i)}" y="${H - 6}" text-anchor="middle">${r.k}</text>`; });
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" role="img" aria-label="Receita, custo e lucro por mês">${o}</svg>
  <div class="lg"><span><i style="background:#dcdde2"></i>Receita</span><span><i style="background:#4a4c55;height:2px"></i>Custo</span><span><i style="background:linear-gradient(90deg,${heat(.4)},${heat(.9)})"></i>Lucro</span><span><i style="background:${cold(.45)}"></i>Prejuízo</span></div>`;
}
function rHeat(W = 760) {
  const rows = R().rows, M = rows.length, ny = Math.ceil(M / 12), sm = W < 500, lw = sm ? 24 : 30, gap = sm ? 3 : 4, cs = (W - lw - gap * 11) / 12, ch = sm ? cs : 34, H = ny * (ch + gap) + 16;
  const mxp = Math.max(1, ...rows.map(r => r.lucro)), mxn = Math.max(1, ...rows.map(r => -r.lucro));
  let o = '';
  for (let yy = 0; yy < ny; yy++) o += `<text x="0" y="${yy * (ch + gap) + ch / 2 + 4}" style="font-weight:600">${sm ? 'A' : 'Ano '}${yy + 1}</text>`;
  for (let c = 0; c < 12; c++) o += `<text x="${lw + c * (cs + gap) + cs / 2}" y="${H - 3}" text-anchor="middle">${sm ? '' : 'mês '}${c + 1}</text>`;
  rows.forEach((r, i) => { const yy = Math.floor(i / 12), c = i % 12, x = lw + c * (cs + gap), y = yy * (ch + gap);
    const t = r.lucro >= 0 ? .16 + .84 * r.lucro / mxp : .85 - .85 * -r.lucro / mxn, f = r.lucro >= 0 ? heat(t) : cold(t);
    const light = r.lucro >= 0 ? t > .62 : t > .7;
    o += `<rect x="${x}" y="${y}" width="${cs}" height="${ch}" rx="5" fill="${f}"/>`; if (!sm) o += `<text x="${x + cs / 2}" y="${y + ch / 2 + 3.5}" text-anchor="middle" style="fill:${light ? '#1d1e22' : '#fff'};font-weight:600;font-size:9.5px">${kf(r.lucro)}</text>`; });
  return `<svg class="ch" viewBox="0 -2 ${W} ${H + 2}" role="img" aria-label="Mapa de calor do lucro por mês">${o}</svg>
  <div class="lg"><span><i style="width:60px;background:linear-gradient(90deg,${COLD.join(',')})"></i>prejuízo</span><span><i style="width:90px;background:linear-gradient(90deg,${HEAT.slice(1).join(',')})"></i>pouco lucro → muito lucro</span></div>`;
}
let repW = 330;
const dual = (scr, prt) => `<div class="scr">${scr(repW)}</div><div class="prt">${prt()}</div>`;
function buildReport() {
  const pp = $('paper'), cs = getComputedStyle(pp); repW = Math.round(Math.min(760, Math.max(280, pp.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))));
  if (repW >= 500) repW = 760;
  const r = R(), L = r.rows.at(-1), M = r.M, t = r.tot, sub = hasSub(), one = P.p.some(p => p.t === 'one');
  const today = new Date().toLocaleDateString('pt-BR', {day: '2-digit', month: 'long', year: 'numeric'});
  const nome = esc(P.nome || 'Ideia sem nome'), m = L.rec ? L.lucro / L.rec : 0;
  const ng = v => v < -.5 ? 'neg' : '';
  const K = [
    ['Caixa no fim', brl(L.caixa), L.caixa],
    [`Lucro no mês ${M}`, brl(L.lucro), L.lucro],
    [`Receita no mês ${M}`, brl(L.rec), 0],
    [`Custo no mês ${M}`, brl(L.custo), 0],
    [`Margem no mês ${M}`, L.rec ? pc(m) : '–', m],
    ['Receita total no período', brl(t.rec), 0],
    ['Lucro total no período', brl(t.lucro), t.lucro],
    ['Capital necessário', brl(-r.minC), 0],
    ['Lucro positivo a partir do', mesC(r.be), 0],
    ['Investimento volta no', mesC(r.pb), 0],
    [sub ? 'Clientes ativos no fim' : 'Vendas no último mês', sub ? n0(L.cli) : n0(L.un), 0],
    ['Receita recorrente por ano', brl(L.rRec * 12), 0]
  ];
  const parts = [];
  if (P.inv > 0) parts.push(`começa com ${brl(P.inv)} investidos`);
  if (-r.minC > 0 && r.mi > 0) parts.push(`o caixa desce até ${brl(r.minC)} no mês ${r.mi}`);
  parts.push(r.pb == null ? `o dinheiro não volta em ${M} meses` : r.pb === 0 ? 'o caixa nunca fica negativo' : `o dinheiro volta no mês ${r.pb}`);
  parts.push(r.be == null ? `o mês não fica no azul em ${M} meses` : `o lucro mensal fica positivo ${r.be === 1 ? 'desde o primeiro mês' : 'a partir do mês ' + r.be}`);
  const frase = parts.join(', '); 
  const scen = [...(hasSub() ? [['Clientes ativos no fim', k => n0(cenCli(k).fim)], ['Clientes novos por mês', k => (Math.round(cenCli(k).novos * 10) / 10).toLocaleString('pt-BR')], ['Cancelamento ao mês', k => (Math.round(cenCli(k).ch * 10) / 10).toLocaleString('pt-BR') + '%']] : []), ['Caixa no fim', k => brl(S[k].rows.at(-1).caixa)], [`Lucro no mês ${M}`, k => brl(S[k].rows.at(-1).lucro)], ['Receita total', k => brl(S[k].tot.rec)], ['Lucro total', k => brl(S[k].tot.lucro)],
    ['Capital necessário', k => brl(-S[k].minC)], ['Investimento volta', k => mesC(S[k].pb)], ['Lucro positivo a partir', k => mesC(S[k].be)]];
  const wf = [['Receita', t.rec], ['Impostos', -t.imp], ['Taxas e comissões', -(t.tx + t.com)], ['Custos diretos', -t.vari], ['Custos fixos', -t.fix], ['Marketing', -t.mk], [t.lucro >= 0 ? 'Lucro' : 'Prejuízo', t.lucro]];
  const tor = tornadoData();
  const ptab = P.p.map((p, j) => { const s = r.st[j];
    return `<tr><td>${esc(p.n)}</td><td>${p.t === 'sub' ? 'Assinatura' : 'Avulso'}</td><td>${brl(p.pr)}${p.t === 'sub' ? '/mês' : ''}</td><td>${p.t === 'sub' ? brl(p.st) : '–'}</td><td>${p.t === 'sub' ? n1(p.c0) + ' / ' + n1(p.nc) : n1(p.q) + '/mês'}</td><td>${p.t === 'sub' ? n1(p.ch) + '%' : '–'}</td><td>${brl(p.cv)}</td><td>${brl(s.rev)}</td><td class="${ng(s.cont)}">${brl(s.cont)}</td></tr>`; }).join('');
  const gen = [['Crescimento das vendas novas', n1(P.gn || 0) + '% ao mês'], ['Custos fixos', brl(P.fixo || 0) + '/mês'], ['Marketing', brl(P.mkt || 0) + '/mês'], ['Impostos', n1(P.tax || 0) + '% da receita'],
    ['Taxas de pagamento', n1(P.pay || 0) + '% da receita'], ['Comissão de venda', n1(P.com || 0) + '% das vendas novas'], ['Investimento inicial', brl(P.inv || 0)], ['Reajuste anual', n1(P.reaj || 0) + '%'], ['Período', M + ' meses'], ['Cenário', CEN[P.cen]]];
  const fxs = r.f, sens = P.cen === 'real' ? 'Cenário realista: números exatamente como digitados.' : `Cenário ${CEN[P.cen].toLowerCase()}: vendas novas × ${n1(fxs.g)} e cancelamento × ${n1(fxs.c)} em relação ao digitado.`;
  const tot = P.s.reduce((a, s) => a + (+s.p || 0), 0);
  const cols = `<th>Mês</th>${sub ? '<th>Clientes</th>' : ''}${one ? '<th>Vendas</th>' : ''}<th>Receita</th><th>Custo</th><th>Lucro</th><th>Caixa</th>`;
  const html = `
  <header class="rh"><svg aria-hidden="true"><use href="#coin"/></svg><div class="wm">vini<b>sim</b></div><div class="t">Relatório de previsão<br>de lucro e receita</div></header>
  <section>
    <h1>${nome}</h1>
    <div class="meta"><span>Cenário <b>${CEN[P.cen]}</b></span><span>Período <b>${M} meses</b></span><span>Gerado em <b>${today}</b></span></div>
    <div class="hero2"><div><span class="sub" style="margin:0">Caixa no fim de ${M} meses</span><div class="v ${ng(L.caixa)}">${brl(L.caixa)}</div></div><p>${esc(frase.charAt(0).toUpperCase() + frase.slice(1))}.</p></div>
    <div class="kg">${K.map(k => `<div><span>${k[0]}</span><b class="${ng(k[2])}">${k[1]}</b></div>`).join('')}</div>
  </section>
  <section><h3>Caixa acumulado</h3><p class="sub">Dinheiro em caixa mês a mês, já contando o investimento inicial, nos três cenários</p>${dual(w => rCash(w, Math.round(w * .62), w < 500 ? 's' : 'p'), () => rCash())}</section>
  <section><h3>Comparação dos cenários</h3><div class="tw2"><table><thead><tr><th></th>${['pes', 'real', 'oti'].map(k => `<th>${CEN[k]}</th>`).join('')}</tr></thead><tbody>
    ${scen.map(([l, f]) => `<tr><td>${l}</td>${['pes', 'real', 'oti'].map(k => `<td>${f(k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section><h3>Receita, custo e lucro por mês</h3><p class="sub">Cenário ${CEN[P.cen].toLowerCase()}</p>${dual(w => rBars(w, Math.round(w * .6)), () => rBars())}</section>
  <section><h3>Mapa de calor do lucro</h3><p class="sub">Lucro de cada mês em cores de câmera térmica: quanto mais quente, maior o lucro</p>${dual(w => rHeat(w), () => rHeat())}</section>
  <section><h3>Para onde vai a receita</h3><p class="sub">Soma dos ${M} meses</p><table><tbody>${wf.map(([l, v], i) => `<tr><td>${l}</td><td style="width:45%"><span class="bar"><i style="width:${t.rec ? Math.min(100, Math.abs(v) / t.rec * 100) : 0}%;background:${i === 0 ? heat(.45) : i === wf.length - 1 ? (v < 0 ? cold(.45) : heat(.8)) : '#b9bcc5'}"></i></span></td><td class="${ng(v)}">${brl(v)}</td><td>${t.rec ? pc(v / t.rec) : '–'}</td></tr>`).join('')}</tbody></table></section>
  <section><h3>Premissas da simulação</h3><p class="sub">${esc(sens)}</p>
    <div class="tw2"><table><thead><tr><th>Produto</th><th>Tipo</th><th>Preço</th><th>Implantação</th><th>Clientes iniciais / novos ou vendas</th><th>Cancel.</th><th>Custo</th><th>Receita no período</th><th>Contribuição</th></tr></thead><tbody>${ptab || '<tr><td colspan="9">Nenhum produto</td></tr>'}</tbody></table></div>
    <div class="two"><dl>${gen.slice(0, 5).map(g => `<dt>${g[0]}</dt><dd>${g[1]}</dd>`).join('')}</dl><dl>${gen.slice(5).map(g => `<dt>${g[0]}</dt><dd>${g[1]}</dd>`).join('')}</dl></div>
  </section>
  ${P.s.length ? `<section><h3>Sócios</h3><div class="tw2"><table><thead><tr><th>Sócio</th><th>Participação</th><th>Parte do caixa no fim</th><th>Lucro do último mês</th></tr></thead><tbody>${P.s.map(s => `<tr><td>${esc(s.n || 'Sócio')}</td><td>${n1(s.p)}%</td><td>${brl(Math.max(0, L.caixa) * s.p / 100)}</td><td>${brl(Math.max(0, L.lucro) * s.p / 100)}</td></tr>`).join('')}</tbody></table></div>${Math.abs(tot - 100) > .01 ? `<p class="sub neg">As participações somam ${n1(tot)}%.</p>` : ''}</section>` : ''}
  ${tor.out.length ? `<section><h3>O que mais mexe no caixa</h3><p class="sub">Caixa no fim se cada item for 20% menor ou 20% maior (hoje ${brl(tor.base)})</p><table><thead><tr><th>Item</th><th>20% menor</th><th>20% maior</th><th>Diferença</th></tr></thead><tbody>${tor.out.map(d => `<tr><td>${d.l}</td><td class="${ng(d.lo)}">${brl(d.lo)}</td><td class="${ng(d.hi)}">${brl(d.hi)}</td><td>${brl(Math.abs(d.hi - d.lo))}</td></tr>`).join('')}</tbody></table></section>` : ''}
  <section class="pgb" style="break-inside:auto;page-break-inside:auto"><h3>Fluxo de caixa mês a mês</h3><p class="sub">Cenário ${CEN[P.cen].toLowerCase()}</p><div class="tw2"><table><thead><tr>${cols}</tr></thead><tbody>
    ${r.rows.map(w => `<tr><td>${w.k}</td>${sub ? `<td>${Math.round(w.cli)}</td>` : ''}${one ? `<td>${Math.round(w.un)}</td>` : ''}<td>${brl(w.rec)}</td><td>${brl(w.custo)}</td><td class="${ng(w.lucro)}">${brl(w.lucro)}</td><td class="${ng(w.caixa)}">${brl(w.caixa)}</td></tr>`).join('')}
    <tr class="cur"><td>Total</td>${sub ? '<td></td>' : ''}${one ? '<td></td>' : ''}<td>${brl(t.rec)}</td><td>${brl(t.custo)}</td><td class="${ng(t.lucro)}">${brl(t.lucro)}</td><td class="${ng(L.caixa)}">${brl(L.caixa)}</td></tr></tbody></table></div></section>
  <p class="fn">Previsão feita no ViniSim a partir das premissas acima. É uma simulação, não uma garantia de resultado: preços, vendas e custos reais podem mudar.</p>`;
  $('paper').innerHTML = html;
}
const repTitle = () => 'ViniSim - ' + ((P.nome || 'Ideia').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Ideia') + ' - previsao';
function openReport() {
  tap(); const el = $('rep'); el.hidden = false; buildReport(); $('rsc').scrollTop = 0;
  if (!RM) { G.fromTo(el, {autoAlpha: 0}, {autoAlpha: 1, duration: .3}); G.fromTo('#paper', {y: 40, scale: .97}, {y: 0, scale: 1, duration: .55, ease: 'power3.out'}); G.from($$('#paper > section'), {opacity: 0, y: 16, duration: .5, stagger: .06, delay: .1, ease: 'power2.out', clearProps: 'all'}); }
}
const closeReport = () => { const el = $('rep'); if (el.hidden) return false; tap(); if (RM) el.hidden = true; else G.to(el, {autoAlpha: 0, duration: .22, onComplete: () => { el.hidden = true; G.set(el, {clearProps: 'all'}); }}); return true; };
document.addEventListener('click', e => { if (e.target.closest('[data-rep]')) openReport(); });
$('rClose').onclick = closeReport;
$('rPdf').onclick = () => { tap();
  try { if (window.Android && Android.print) { Android.print(repTitle()); return; } } catch (e) {}
  const t0 = document.title; document.title = repTitle(); toast('Escolha "Salvar como PDF" na impressão');
  setTimeout(() => { try { window.print(); } catch (e) { toast('Não deu para abrir a impressão aqui'); } document.title = t0; }, 350);
};

/* ---------- toast ---------- */
let tTl = null;
function toast(msg, act, fn) {
  const t = $('toast'), btn = $('tB'); $('tT').textContent = msg;
  btn.hidden = !act; btn.textContent = act || ''; btn.onclick = act ? () => { tap(); fn && fn(); hide(); } : null;
  if (tTl) tTl.kill();
  const hide = () => G.to(t, {autoAlpha: 0, y: 20, duration: .25, ease: 'power2.in'});
  tTl = G.timeline().fromTo(t, {autoAlpha: 0, y: 20, xPercent: -50, x: 0, scale: .92}, {autoAlpha: 1, y: 0, scale: 1, duration: .45, ease: 'back.out(2)'}).add(hide, act ? 4.5 : 2);
}

/* ---------- vidro líquido: refração só onde o motor suporta ---------- */
/* ---------- vidro líquido: refração com separação de cor (técnica do site da Metro Boutique, mais forte) ---------- */
(() => {
  const NS = 'http://www.w3.org/2000/svg', ua = navigator.userAgent;
  let ok = false; try { ok = /Chrome\//.test(ua) && CSS.supports('backdrop-filter', 'url(#x)'); } catch (e) {}
  let defs = null, n = 0;
  const host = () => { if (defs) return defs; const s = document.createElementNS(NS, 'svg'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none'; defs = document.createElementNS(NS, 'defs'); s.appendChild(defs); document.body.appendChild(s); return defs; };
  // mapa de deslocamento: neutro no meio, curva forte de vidro convexo no aro
  const mapa = (w, h, r, aro) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x2 = c.getContext('2d'), img = x2.createImageData(w, h), D = img.data;
    const sdf = (x, y) => { const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + .5, py = y + .5, d = -sdf(px, py); let dx = 0, dy = 0;
      if (d < aro && d > -1) {
        const nx = sdf(px + 1, py) - sdf(px - 1, py), ny = sdf(px, py + 1) - sdf(px, py - 1), L = Math.hypot(nx, ny) || 1;
        const t = 1 - Math.max(0, d) / aro, m = 1 - Math.sqrt(1 - t * t);
        dx = -(nx / L) * m; dy = -(ny / L) * m;
      }
      const i = (y * w + x) * 4; D[i] = 128 + dx * 127; D[i + 1] = 128 + dy * 127; D[i + 2] = 128; D[i + 3] = 255;
    }
    x2.putImageData(img, 0, 0); return c.toDataURL();
  };
  const filtro = el => {
    const w = Math.max(2, Math.round(el.offsetWidth)), h = Math.max(2, Math.round(el.offsetHeight));
    if (el._vf && el._vf.w === w && el._vf.h === h) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const aro = Math.max(10, Math.min(h * .5, 34)), k = Math.min(86, aro * 2.5);
    const id = (el._vf && el._vf.id) || 'vf' + (++n), m = mapa(w, h, r, aro);
    const ch = (s, mx, out) => `<feDisplacementMap in="b" in2="m" scale="${(k * s).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${out}"/><feColorMatrix in="d${out}" type="matrix" values="${mx}" result="${out}"/>`;
    const f = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/>
      <feImage href="${m}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/>
      ${ch(1, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'r')}
      ${ch(1.2, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'g')}
      ${ch(1.4, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'l')}
      <feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="l" mode="screen" result="rgb"/>
      <feColorMatrix in="rgb" type="saturate" values="1.8"/></filter>`;
    const d = host(); const o = d.querySelector('#' + id); if (o) o.remove();
    d.insertAdjacentHTML('beforeend', f);
    el._vf = {id, w, h}; el.style.setProperty('--vf', `url(#${id})`);
  };
  const ro = ok && 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => filtro(e.target))) : null;
  window.vidro = el => { if (!el || el.classList.contains('vl')) return; el.classList.add('vl'); if (!ok) return; el.classList.add('vr'); filtro(el); if (ro) ro.observe(el); };
  ['dock', 'toast'].forEach(i => vidro($(i))); vidro(document.querySelector('.live')); vidro(document.querySelector('.rbar'));
})();

/* ---------- fundo vivo ---------- */
if (!RM) {
  G.to('#fx .b1', {x: 90, y: 120, duration: 14, ease: 'sine.inOut', yoyo: true, repeat: -1});
  G.to('#fx .b2', {x: -110, y: -80, duration: 17, ease: 'sine.inOut', yoyo: true, repeat: -1});
  G.to('#fx .b3', {x: 120, y: -60, duration: 19, ease: 'sine.inOut', yoyo: true, repeat: -1});
}
let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setSeg(false); moveLens(cur, false); RENDER[cur](false); }, 120); });

/* ---------- início ---------- */
G.set('#toast', {xPercent: -50, x: 0, left: '50%'});
renderMontar();
S = {pes: sim('pes'), real: sim('real'), oti: sim('oti')}; drawCens();
$$('.mM').forEach(e => e.textContent = S.real.M);
const start = () => { setSeg(false); go('painel', true); };
if (RM) { $('splash').remove(); start(); }
else {
  const tl = G.timeline({onComplete: () => $('splash').remove()});
  tl.from('.spcoin', {rotateY: -540, scale: .3, opacity: 0, duration: 1.3, ease: 'power3.out'})
    .from('.spw span', {yPercent: 110, opacity: 0, duration: .6, ease: 'back.out(2)', stagger: .05}, .55)
    .from('.spt', {opacity: 0, y: 8, duration: .4}, 1)
    .to('.spcoin', {scale: 1.08, duration: .2, yoyo: true, repeat: 1, ease: 'power2.inOut'}, 1.3)
    .add(start, 1.65)
    .to('#splash', {autoAlpha: 0, scale: 1.04, duration: .5, ease: 'power2.in'}, 1.6);
}
/* ---------- sliders: only the knob drags ---------- */
(() => {
  const TH = 20, HIT = 24;
  const ranges = () => [...document.querySelectorAll('input[type=range]')].filter(r => !r.disabled && r.offsetParent);
  const thumbX = (r, b) => { const mn = +r.min, mx = +r.max; const f = mx > mn ? (+r.value - mn) / (mx - mn) : 0; return b.left + TH / 2 + f * (b.width - TH); };
  const hit = (x, y) => { const top = document.elementFromPoint(x, y); if (!top) return null; for (const r of ranges()) { if (!r.parentElement.contains(top)) continue; const b = r.getBoundingClientRect(); if (Math.abs(y - (b.top + b.height / 2)) <= HIT && Math.abs(x - thumbX(r, b)) <= HIT) return r; } return null; };
  let drag = null, off = 0, pid = null;
  const setFrom = x => { const r = drag, b = r.getBoundingClientRect(), mn = +r.min, mx = +r.max; const f = Math.max(0, Math.min(1, (x - off - b.left - TH / 2) / (b.width - TH || 1))); const old = r.value; r.value = mn + f * (mx - mn); if (r.value !== old) r.dispatchEvent(new Event('input', {bubbles: true})); };
  document.addEventListener('touchstart', e => { const t = e.touches[0]; if (e.touches.length === 1 && hit(t.clientX, t.clientY)) e.preventDefault(); }, {passive: false, capture: true});
  document.addEventListener('pointerdown', e => { if (drag || (e.pointerType === 'mouse' && e.button !== 0)) return; const r = hit(e.clientX, e.clientY); if (!r) return; e.preventDefault(); drag = r; pid = e.pointerId; off = e.clientX - thumbX(r, r.getBoundingClientRect()); r.classList.add('drag'); r.focus({preventScroll: true}); }, true);
  addEventListener('pointermove', e => { if (drag && e.pointerId === pid) { e.preventDefault(); setFrom(e.clientX); } }, {passive: false});
  const end = e => { if (!drag || e.pointerId !== pid) return; const r = drag; drag = null; r.classList.remove('drag'); r.dispatchEvent(new Event('change', {bubbles: true})); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
})();
})();
