// Coletor · listas: o que está no stage (modo Saída) e o que está a caminho e falta buscar (modo Chegada).
// Contam na hora os bips daqui que ainda estão indo para a planilha (gaiolasAgora, em fila.js).
'use strict';
const ha = t => { const m = Math.max(0, Math.round((Date.now() + DRIFT - t) / 60000)); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h ${m % 60} min`; };
let listaAnterior = '', camNaTela = {};
// ---------- Saída: no pé do cartão, quantas gaiolas da letra ainda estão na rua da última saída ----------
// O coletor não sabe onde a pessoa está: a rua troca só quando ela expede uma gaiola de outra rua. A conta segue a planilha sozinha.
let SAIDA = ls.get('vol-saida', null);                  // {letras, side, rua, dia, t}: a última saída deste aparelho
function guardarSaida(c) {
  const s = saidaDe(c);                                // gaiola que não estava no stage: continua a rua de antes
  if (s && EST) { SAIDA = Object.assign(s, {dia: EST.dia, t: Date.now() + DRIFT}); ls.set('vol-saida', SAIDA); }
}
function drawFaltam() {
  const e = $('#faltam'), s = M.mode === 'saida' && SAIDA && EST && EST.dia === SAIDA.dia ? SAIDA : null;
  e.hidden = !s;
  if (!s) return;
  const n = faltamNaRua(gaiolasAgora(), s), h = `${n ? '' : ICON.ok}<span>${esc(faltamTexto(n, s)).replace(/(\d+)(?= gaiolas?)/, '<b>$1</b>')}</span>`;
  if (e.feito !== h) { e.innerHTML = h; e.feito = h; e.classList.toggle('zero', !n); }
  umaLinha(e.lastChild, 20, 15);
}
/** Uma linha só: a letra diminui até caber, sem quebrar a linha. */
function umaLinha(el, max, min) {
  let f = max; el.style.fontSize = f + 'px';
  while (el.scrollWidth > el.clientWidth && f > min) el.style.fontSize = --f + 'px';
}
addEventListener('resize', drawFaltam);
function drawLista() {
  const L = $('#lista');
  if (M.mode === 'stage') { L.hidden = true; L.innerHTML = ''; listaAnterior = ''; camNaTela = {}; return; }
  L.hidden = false;
  if (!EST) { L.innerHTML = `<p class="vazio">Carregando a lista…</p>`; return; }
  const cs = gaiolasAgora();
  let h = '', cam = [];
  if (M.mode === 'saida') {
    const lado = PREF.lado, arm = cs.filter(c => c.st === 'arm' && c.side === lado);
    const ruas = {};
    for (const c of arm) (ruas[c.rua] = ruas[c.rua] || []).push(c);
    h += `<div class="lh"><h3>No stage<small>${arm.length} ${arm.length === 1 ? 'gaiola' : 'gaiolas'}</small></h3><div class="seg" role="group" aria-label="Lado">${['B', 'A'].map(k => `<button type="button" data-lado="${k}" aria-pressed="${lado === k}">Lado ${k}</button>`).join('')}</div></div>`;
    const ks = Object.keys(ruas).map(Number).sort((a, b) => a - b);
    h += ks.length ? ks.map(r => {
      const m = new Map();
      for (const c of ruas[r]) { const k = rotulo(c.r); const o = m.get(k) || {n: 0, s: 0}; o.n++; if (c.area === 's') o.s++; m.set(k, o); }
      const chips = Array.from(m).sort((a, b) => a[0].localeCompare(b[0], 'pt', {numeric: true})).map(([k, o]) => `<span class="${o.s === o.n ? 's' : ''}" data-r="${esc(k)}">${esc(k)}${o.n > 1 ? `<em>×${o.n}</em>` : ''}</span>`).join('');
      return `<div class="rgrp"><b>Rua ${r}</b><div class="rchips">${chips}</div></div>`;
    }).join('') : `<p class="vazio">Nenhuma gaiola no stage do lado ${lado}.</p>`;
  } else {
    cam = cs.filter(c => c.st === 'cam').sort((a, b) => b.ts - a.ts);
    h += `<div class="lh"><h3>A caminho da vaga<small>${cam.length}</small></h3></div>`;
    h += cam.length ? cam.map(c => {
      const p = resumoDaRota(cs, c.r[0]), rot = rotulo(c.r), v = vagasDe(c.r), k = `${p.chegou} de ${p.total}`;
      return `<div class="cam" data-g="${esc(c.g || c.id)}"><span class="rr${rot.length > 5 ? ' lg' : ''}">${quebra(rot)}</span><div class="meio"><span>de ${esc(ondeEsta(c))}</span><span>${esc([c.g, c.nsa].filter(Boolean).join(' · '))}</span></div><div class="fim"><time>${ha(c.ts)}</time>${v ? `<em><b>${v}</b> · ${k}</em>` : `<em>${k} chegaram</em>`}</div></div>`;
    }).join('')
      : `<p class="vazio">Nenhuma gaiola a caminho agora.</p>`;
    // rotas que já começaram a chegar e ainda têm gaiola no stage: o que falta buscar
    const codes = Array.from(new Set(cs.filter(c => c.st === 'ok').reduce((todas, c) => todas.concat(c.r), [])));
    const faltas = codes.map(code => { const all = cs.filter(c => c.r.includes(code)); const st = all.filter(c => c.st === 'arm'); return {code, st, k: all.filter(c => c.st === 'ok').length, t: all.length}; }).filter(f => f.st.length);
    if (faltas.length) h += `<div class="lh"><h3>Falta buscar<small>${faltas.length} ${faltas.length === 1 ? 'rota' : 'rotas'}</small></h3></div>` + faltas.map(f => `<div class="falta"><b>${esc(f.code)}</b><span>${esc(Array.from(new Set(f.st.map(ondeEsta))).join(' · '))}</span><em>${f.k} de ${f.t}</em></div>`).join('');
  }
  if (h === listaAnterior) return;
  L.innerHTML = h; listaAnterior = h;
  const antes = camNaTela; camNaTela = {};                // só a gaiola que acabou de entrar na lista aparece com movimento
  L.querySelectorAll('.cam').forEach(e => { camNaTela[e.dataset.g] = 1; if (!antes[e.dataset.g]) e.classList.add('novo'); });
}
$('#lista').addEventListener('click', e => { const b = e.target.closest('[data-lado]'); if (b) { PREF.lado = b.dataset.lado; ls.set('vol-pref', PREF); drawLista(); } });
setInterval(() => { if (M.mode === 'chegada') drawLista(); }, 30000);
