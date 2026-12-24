// Painel · o mapa: tamanho, câmera (enquadrar e zoom) e gestos de arrastar e pinçar.
'use strict';
// ================= mapa: câmera e gestos =================
const map = $('#map'), stage = $('#stage'), cg = $('#cg'), ov = $('#ov'), fx = $('#fx'), panel = $('#panel');
const VB = [1000, 1000 / G.aspect];
for (const id of ['lines', 'fog', 'path', 'fly']) { const e = $('#' + id); e.setAttribute('viewBox', `0 0 ${VB[0]} ${VB[1]}`); e.setAttribute('preserveAspectRatio', 'none'); }
for (const id of ['fm', 'fmr', 'fogr']) { const e = $('#' + id); e.setAttribute('x', 0); e.setAttribute('y', 0); e.setAttribute('width', VB[0]); e.setAttribute('height', VB[1]); }
const PASSO_DA_GAIOLA = G.B[0].slots[1][0] - G.B[0].slots[0][0];            // de uma gaiola à vizinha; com menos de 17 pontos na tela, as rotas de uma rua se juntam (rotulos.js)
let fitW = 1, fitH = 1, s = 1, tx = 0, ty = 0, abertura = 0;          // abertura: quando a planta começou a aparecer (performance.now)
function layout() {
  const cw = map.clientWidth, ch = map.clientHeight;
  fitW = Math.min(cw, ch * G.aspect); fitH = fitW / G.aspect;
  stage.style.width = fitW + 'px'; stage.style.height = fitH + 'px'; stage.style.setProperty('--u', (1000 / fitW).toFixed(5));
  clamp(); apply();
}
function clamp() { const cw = map.clientWidth, ch = map.clientHeight, w = fitW * s, h = fitH * s;
  tx = Math.min(cw * .55, Math.max(cw * .45 - w, tx)); ty = Math.min(ch * .55, Math.max(ch * .45 - h, ty)); }
function apply(fly, kind = 'fly') { stage.classList.remove('fly', 'glide', 'abre'); if (fly && !RM) stage.classList.add(kind); stage.style.transform = `translate(${tx}px,${ty}px) scale(${s})`; stage.style.setProperty('--inv', (1 / s).toFixed(5)); stage.classList.toggle('junto', PASSO_DA_GAIOLA * fitW * s < 17); }
/** O que cobre o mapa em cada borda: o cabeçalho, a faixa do que falta expedir, o painel e a busca. */
function insets() {
  const wide = innerWidth >= 900, on = panel.classList.contains('on'), faixa = st.v === 'falta' && $('#falta');      // a faixa entra deslizando: vale o lugar em que ela para
  return {t: faixa ? faixa.offsetTop + faixa.offsetHeight + 8 : 84, r: wide && on ? 432 : 20, b: !wide && on ? panel.offsetHeight + 12 : 94, l: wide ? 76 : 16};
}
/** Roda f quando a câmera termina de chegar: o fim de um movimento do .stage que começou depois desta chamada (o fim
 *  da etapa anterior, que pode chegar atrasado, não conta). Se ela não se mexer, depois de ms. */
function aposCamera(f, ms) {
  let feito = false, saiu = false;
  const doPalco = e => e.target === stage && e.propertyName === 'transform';
  const ini = e => { if (doPalco(e)) saiu = true; }, ao = e => { if (saiu && doPalco(e)) fim(); };
  const fim = () => { if (feito) return; feito = true; stage.removeEventListener('transitionrun', ini); stage.removeEventListener('transitionend', ao); f(); };
  stage.addEventListener('transitionrun', ini); stage.addEventListener('transitionend', ao); setTimeout(fim, ms);
}
function enquadrar(rc, cap = 4, pf = .06, kind = 'fly') {
  const I = insets(), cw = map.clientWidth, ch = map.clientHeight, aw = Math.max(80, cw - I.l - I.r), ah = Math.max(80, ch - I.t - I.b);
  const x0 = rc[0] * fitW, y0 = rc[1] * fitH, w = (rc[2] - rc[0]) * fitW, h = (rc[3] - rc[1]) * fitH;
  s = Math.max(.6, Math.min(cap, aw / (w * (1 + 2 * pf)), ah / (h * (1 + 2 * pf))));
  tx = I.l + aw / 2 - (x0 + w / 2) * s; ty = I.t + ah / 2 - (y0 + h / 2) * s; clamp(); apply(true, kind);
}
function zoomAt(px, py, f, fly) { const ns = Math.max(.6, Math.min(8, s * f)); tx = px - (px - tx) * ns / s; ty = py - (py - ty) * ns / s; s = ns; clamp(); apply(fly); }
const pts = new Map(); let drag = false, pinch = null, sup = false;
const pinf = () => { const [a, b] = [...pts.values()]; return {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2}; };
map.addEventListener('pointerdown', e => { if (e.button > 0) return; pts.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY});
  if (pts.size === 2) { drag = true; for (const id of pts.keys()) try { map.setPointerCapture(id); } catch (_) {} pinch = pinf(); } });
map.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return;
  if (pts.size === 1) { if (!drag && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 7) { drag = true; try { map.setPointerCapture(e.pointerId); } catch (_) {} }
    if (drag) { tx += e.clientX - p.x; ty += e.clientY - p.y; clamp(); apply(); } }
  p.x = e.clientX; p.y = e.clientY;
  if (pts.size === 2 && pinch) { const q2 = pinf(); zoomAt(q2.cx, q2.cy, q2.d / pinch.d); tx += q2.cx - pinch.cx; ty += q2.cy - pinch.cy; clamp(); apply(); pinch = q2; } });
const endP = e => { if (!pts.delete(e.pointerId)) return; if (pts.size < 2) pinch = null; if (!pts.size) { if (drag) { sup = true; setTimeout(() => { sup = false; }, 0); } drag = false; } };
map.addEventListener('pointerup', endP); map.addEventListener('pointercancel', endP);
map.addEventListener('click', e => { if (sup) { e.stopPropagation(); e.preventDefault(); } }, true);
map.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0015)); }, {passive: false});
map.addEventListener('dblclick', e => zoomAt(e.clientX, e.clientY, 1.8, true));
const aproximar = passo => { if (MAPA4D.naTela()) MAPA4D.aproximar(passo); else zoomAt(innerWidth / 2, innerHeight / 2, passo > 0 ? 1.5 : 1 / 1.5, true); };
$('#zIn').onclick = () => aproximar(1);
$('#zOut').onclick = () => aproximar(-1);
$('#zFit').onclick = () => camera();
