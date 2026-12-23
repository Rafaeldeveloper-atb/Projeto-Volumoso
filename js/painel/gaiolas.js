// Painel · as gaiolas desenhadas na planta (peças do atlas) e os efeitos: cair, subir, anel, voo até a sombra e o feixe de luz.
'use strict';
// ================= peças de gaiola: aparecem e somem de verdade =================
const SPR = new Map(), SPC = new Map();          // SPC: o meio de cada peça (frações da planta), para o feixe saber quando passa nela
function buildSprites() {
  const [AW, AH] = G.atlas; let h = '';
  for (const [sd, r, a, p, fx0, fy0, fw, fh, ax, ay, aw, ah] of G.spr) {
    SPC.set(`${sd}-${r}-${a}-${p}`, [fx0 + fw / 2, fy0 + fh * .6]);
    h += `<i data-k="${sd}-${r}-${a}-${p}" style="left:${pct(fx0)};top:${pct(fy0)};width:${pct(fw)};height:${pct(fh)};background-size:${(AW / aw * 100).toFixed(3)}% ${(AH / ah * 100).toFixed(3)}%;background-position:${(ax / (AW - aw) * 100).toFixed(4)}% ${(ay / (AH - ah) * 100).toFixed(4)}%" hidden></i>`;
  }
  cg.innerHTML = h; for (const e of cg.children) SPR.set(e.dataset.k, e);
}
const keyOf = c => `${c.side}-${c.rua}-${c.area}-${c.pos}`;
const slotOf = c => { if (c.rua === 0) return G.xpt[c.side].slots[c.pos]; const g = G[c.side][c.rua - 1];
  return c.area === 'r' ? g.slots[c.pos] : c.area === 'i' ? g.islots[c.pos] : (g.sslots[c.pos] || g.sarea); };
function hideNow(e) { e.hidden = true; e.classList.remove('lift', 'drop', 'hot', 'lit', 'peek'); }
let figurasProntas = false;          // até a imagem das gaiolas chegar, nada aparece: quando chegar, todas caem juntas
function syncSprites(mode) {
  if (!figurasProntas) return;
  const want = new Set(S.cages.filter(c => c.st === 'arm').map(keyOf)), caem = [];
  // na abertura, as gaiolas começam a cair quando a planta já está quase no lugar, rua por rua (o XPT por último)
  const ini = mode === 'intro' ? Math.max(0, abertura + 550 - performance.now()) : 0;
  for (const [k, e] of SPR) {
    const on = want.has(k), shown = !e.hidden && !e.classList.contains('lift');
    if (on && !shown) {
      e.classList.remove('lift', 'drop'); e.hidden = false;
      if (mode && !RM) { const [, r, , p] = k.split('-');
        e.style.animationDelay = mode === 'intro' ? `${ini + Math.max(0, +r - 1) * 110 + (+p % 9) * 24 + (Math.random() * 60 | 0) + (+r === 0 ? 700 : 0)}ms` : '0ms';
        caem.push(e); }
    } else if (!on && shown) {
      if (mode && !RM) { e.classList.remove('drop', 'hot'); e.style.animationDelay = '0ms'; e.classList.add('lift'); setTimeout(() => { if (e.classList.contains('lift')) hideNow(e); }, 1200); }
      else hideNow(e);
    }
  }
  if (caem.length) { void cg.offsetWidth; for (const e of caem) e.classList.add('drop'); }   // uma conta de layout para todas, não uma por gaiola
}
cg.addEventListener('animationend', e => { const n = e.animationName, t = e.target;
  if (n === 'drop') t.classList.remove(n); else if (n === 'lift') hideNow(t); });
function drawLines() {
  let h = '';
  for (const sd of ['B', 'A']) { const [x0, x1] = G.lineX[sd]; for (const g of G[sd]) h += `<line class="rline" x1="${x0 * VB[0]}" x2="${x1 * VB[0]}" y1="${g.line * VB[1]}" y2="${g.line * VB[1]}"/>`; }
  $('#lines').innerHTML = h;
}
function ring(b) {
  if (RM || !b || MAPA4D.naTela()) return; const w = (b[2] - b[0]) * 1.5, e = document.createElement('span'); e.className = 'ring';
  e.style.cssText = `left:${pct((b[0] + b[2]) / 2)};top:${pct(b[3] - (b[3] - b[1]) * .18)};width:${pct(w)};height:${pct(w * G.aspect * .42)}`;
  fx.append(e); setTimeout(() => e.remove(), 1200);
}
function flyArc(from, to) {        // a gaiola excedente "voa" da rua para a sombra
  if (RM || !from || !to || MAPA4D.naTela()) return;
  const a = [ctr(from)[0] * VB[0], from[1] * VB[1] + 4], b = [ctr(to)[0] * VB[0], to[1] * VB[1] + 4], my = Math.min(a[1], b[1]) - 30;
  const d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)} C${a[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  const svg = $('#fly'); svg.innerHTML = `<g><path d="${d}"/><circle><animateMotion dur=".8s" fill="freeze" path="${d}"/></circle></g>`;
  const p = svg.querySelector('path'); p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2);
  setTimeout(() => { if (svg.firstChild && svg.querySelector('path') === p) svg.innerHTML = ''; }, 2400);
}
// ================= feixe de luz =================
// Uma faixa de luz amarela passa uma vez, de um lado para o outro, sobre a área que abriu (XPT, lado ou rua), com a
// moldura da área acendendo junto; cada gaiola acende no instante em que o meio da faixa passa por ela. Várias janelas
// (a rua e a sombra dela) dividem o mesmo feixe: ele atravessa uma e continua na outra, como uma luz só.
const FEIXE = {ms: 1150, ang: 12, curva: [.45, .05, .55, .95]};          // duração, inclinação (graus) e a curva do movimento
const bez = (a, b, u) => 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
function tempoDaCurva(y) {             // o inverso da curva: em que fração do tempo o feixe chega a essa fração do caminho
  const [x1, y1, x2, y2] = FEIXE.curva; let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (bez(y1, y2, m) < y) lo = m; else hi = m; }
  return bez(x1, x2, (lo + hi) / 2);
}
let brilhosFeixe = [];                 // o brilho de cada gaiola do feixe que está passando: sai junto com ele
const gaiolasDoLado = sd => k => k[0] === sd && k[2] !== '0', gaiolasDaRua = (sd, r) => k => k.startsWith(`${sd}-${r}-`);   // rua 0: o XPT
/** areas: retângulos da planta (o recorte aceso da vista); rx: o arredondado deles, na medida da névoa (mapa.js);
 *  quais: as gaiolas que acendem, pela chave da peça (a figura é alta e invade a rua de cima: a posição não serve). */
function feixe(areas, rx, quais) {
  for (const e of fx.querySelectorAll('.feixe')) e.remove();
  for (const a of brilhosFeixe) a.cancel();
  brilhosFeixe = [];
  if (RM || !areas.length) return;                                // feixe([]) só apaga o que estiver passando
  const U = union(areas), W = (U[2] - U[0]) * fitW, H = (U[3] - U[1]) * fitH, tg = Math.tan(FEIXE.ang * Math.PI / 180);
  const bw = Math.max(36, Math.min(170, W * .2)), d = H / 2 * tg + 4, de = -(bw + d), ate = W + d;   // entra toda de fora e sai toda
  for (const b of areas) {
    const e = document.createElement('span'), ox = (b[0] - U[0]) * fitW;
    e.className = 'feixe'; e.innerHTML = '<i></i>';
    e.style.cssText = `${rect(b)};border-radius:${(rx * fitW / VB[0]).toFixed(1)}px;--bw:${bw.toFixed(1)}px;--de:${(de - ox).toFixed(1)}px;--ate:${(ate - ox).toFixed(1)}px;--ms:${FEIXE.ms}ms;--ang:${FEIXE.ang}deg;--curva:cubic-bezier(${FEIXE.curva.join(',')})`;
    fx.append(e); setTimeout(() => e.remove(), FEIXE.ms + 300);
  }
  const cy = (U[1] + U[3]) / 2;
  for (const [k, e] of SPR) {
    if (e.hidden || e.classList.contains('hot') || e.classList.contains('lift') || e.classList.contains('lit')) continue;
    if (!quais(k)) continue;
    const c = SPC.get(k), x = (c[0] - U[0]) * fitW + (c[1] - cy) * fitH * tg;   // a faixa é inclinada: embaixo ela chega depois
    const t = tempoDaCurva(Math.max(0, Math.min(1, (x - bw / 2 - de) / (ate - de)))) * FEIXE.ms;
    // só cor e brilho (sem sombra colorida, que obrigaria a repintar 112 gaiolas por quadro num lado cheio)
    brilhosFeixe.push(e.animate([{filter: 'none'}, {filter: 'brightness(1.28) sepia(.45) saturate(1.9)', offset: .3}, {filter: 'none'}],
      {duration: 680, delay: Math.max(0, t - 200), easing: 'ease-out'}));
  }
}
let litKey = '';
function setLit(side, r) { const k = side ? `${side}-${r}-` : ''; if (k === litKey) return; litKey = k; MAPA4D.acender(side ? {lado: side, rua: +r} : null);
  for (const [kk, e] of SPR) e.classList.toggle('lit', !!k && kk.startsWith(k));
  for (const h of ov.querySelectorAll('.hs.rua,.hs.xp')) h.classList.toggle('on', !!k && `${h.dataset.side}-${h.dataset.r}-` === k); }
function peekCage(c) { MAPA4D.acender({id: c.id}); setTimeout(() => MAPA4D.acender(null), 1200); const e = SPR.get(keyOf(c)); if (!e) return; e.classList.add('peek'); setTimeout(() => e.classList.remove('peek'), 1200); }
