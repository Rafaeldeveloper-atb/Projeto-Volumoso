// Painel · as gaiolas desenhadas na planta (peças do atlas) e os efeitos: cair, subir, anel, voo até a sombra, varredura e onda.
'use strict';
// ================= peças de gaiola: aparecem e somem de verdade =================
const SPR = new Map();
function buildSprites() {
  const [AW, AH] = G.atlas; let h = '';
  for (const [sd, r, a, p, fx0, fy0, fw, fh, ax, ay, aw, ah] of G.spr)
    h += `<i data-k="${sd}-${r}-${a}-${p}" style="left:${pct(fx0)};top:${pct(fy0)};width:${pct(fw)};height:${pct(fh)};background-size:${(AW / aw * 100).toFixed(3)}% ${(AH / ah * 100).toFixed(3)}%;background-position:${(ax / (AW - aw) * 100).toFixed(4)}% ${(ay / (AH - ah) * 100).toFixed(4)}%" hidden></i>`;
  cg.innerHTML = h; for (const e of cg.children) SPR.set(e.dataset.k, e);
}
const keyOf = c => `${c.side}-${c.rua}-${c.area}-${c.pos}`;
const slotOf = c => { if (c.rua === 0) return G.xpt[c.side].slots[c.pos]; const g = G[c.side][c.rua - 1];
  return c.area === 'r' ? g.slots[c.pos] : c.area === 'i' ? g.islots[c.pos] : (g.sslots[c.pos] || g.sarea); };
function hideNow(e) { e.hidden = true; e.classList.remove('lift', 'drop', 'hot', 'lit', 'peek', 'wave'); }
let figurasProntas = false;          // até a imagem das gaiolas chegar, nada aparece: quando chegar, todas caem juntas
function syncSprites(mode) {
  if (!figurasProntas) return;
  const want = new Set(S.cages.filter(c => c.st === 'arm').map(keyOf));
  for (const [k, e] of SPR) {
    const on = want.has(k), shown = !e.hidden && !e.classList.contains('lift');
    if (on && !shown) {
      e.classList.remove('lift'); e.hidden = false;
      if (mode && !RM) { const [, r, , p] = k.split('-');
        e.style.animationDelay = mode === 'intro' ? `${150 + Math.max(0, +r - 1) * 110 + (+p % 9) * 24 + (Math.random() * 60 | 0) + (+r === 0 ? 700 : 0)}ms` : '0ms';
        e.classList.remove('drop'); void e.offsetWidth; e.classList.add('drop'); }
    } else if (!on && shown) {
      if (mode && !RM) { e.classList.remove('drop', 'hot', 'wave'); e.style.animationDelay = '0ms'; e.classList.add('lift'); setTimeout(() => { if (e.classList.contains('lift')) hideNow(e); }, 1200); }
      else hideNow(e);
    }
  }
}
cg.addEventListener('animationend', e => { const n = e.animationName, t = e.target;
  if (n === 'drop' || n === 'wave') t.classList.remove(n); else if (n === 'lift') hideNow(t); });
function drawLines() {
  let h = '';
  for (const sd of ['B', 'A']) { const [x0, x1] = G.lineX[sd]; for (const g of G[sd]) h += `<line class="rline" x1="${x0 * VB[0]}" x2="${x1 * VB[0]}" y1="${g.line * VB[1]}" y2="${g.line * VB[1]}"/>`; }
  $('#lines').innerHTML = h;
}
function ring(b) {
  if (RM || !b) return; const w = (b[2] - b[0]) * 1.5, e = document.createElement('span'); e.className = 'ring';
  e.style.cssText = `left:${pct((b[0] + b[2]) / 2)};top:${pct(b[3] - (b[3] - b[1]) * .18)};width:${pct(w)};height:${pct(w * G.aspect * .42)}`;
  fx.append(e); setTimeout(() => e.remove(), 1200);
}
function flyArc(from, to) {        // a gaiola excedente "voa" da rua para a sombra
  if (RM || !from || !to) return;
  const a = [ctr(from)[0] * VB[0], from[1] * VB[1] + 4], b = [ctr(to)[0] * VB[0], to[1] * VB[1] + 4], my = Math.min(a[1], b[1]) - 30;
  const d = `M${a[0].toFixed(1)} ${a[1].toFixed(1)} C${a[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  const svg = $('#fly'); svg.innerHTML = `<g><path d="${d}"/><circle><animateMotion dur=".8s" fill="freeze" path="${d}"/></circle></g>`;
  const p = svg.querySelector('path'); p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2);
  setTimeout(() => { if (svg.firstChild && svg.querySelector('path') === p) svg.innerHTML = ''; }, 2400);
}
function sweep(b) {
  if (RM) return; const e = document.createElement('span'); e.className = 'sweep'; e.style.cssText = rect(b); e.innerHTML = '<i></i>';
  fx.append(e); setTimeout(() => e.remove(), 1300);
}
let litKey = '';
function setLit(side, r) { const k = side ? `${side}-${r}-` : ''; if (k === litKey) return; litKey = k;
  for (const [kk, e] of SPR) e.classList.toggle('lit', !!k && kk.startsWith(k));
  for (const h of ov.querySelectorAll('.hs.rua,.hs.xp')) h.classList.toggle('on', !!k && `${h.dataset.side}-${h.dataset.r}-` === k); }
function wave(side) { for (let r = 1; r <= 7; r++) setTimeout(() => { for (const [k, e] of SPR) if (k.startsWith(`${side}-${r}-`) && !e.hidden && !e.classList.contains('hot') && !e.classList.contains('drop')) { e.classList.remove('wave'); void e.offsetWidth; e.classList.add('wave'); } }, 650 + r * 90); }
function xwave(side) { for (let row = 0; row < 4; row++) setTimeout(() => { for (const [k, e] of SPR) { const [sd, r, , p] = k.split('-'); if (sd === side && r === '0' && Math.floor(+p / 10) === row && !e.hidden && !e.classList.contains('hot')) { e.classList.remove('wave'); void e.offsetWidth; e.classList.add('wave'); } } }, row * 130); }
function peekCage(c) { const e = SPR.get(keyOf(c)); if (!e) return; e.classList.add('peek'); setTimeout(() => e.classList.remove('peek'), 1200); }
