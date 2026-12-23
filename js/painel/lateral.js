// Painel · painel lateral: lado, rua, XPT e rota, com os botões de saída para a vaga e de stagear.
'use strict';
// ================= painel =================
let selId = 0, painelDe = '', FORA = new Map();                         // FORA: gaiolas fora do lugar (foraDoLugar, em estado.js)
const AVISO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 16.5v.5"/></svg>';
// Redesenhar o mesmo lugar (um bip de outro aparelho, outra gaiola escolhida) não volta ao topo nem repete as animações.
function setPanel(html) {
  const on = !!html; document.body.classList.toggle('pon', on);
  if (on) {
    const k = JSON.stringify([st.v, st.side, st.r, st.code]), mesmo = k === painelDe && panel.classList.contains('on'), y = panel.scrollTop;
    panel.innerHTML = `<div class="pc${mesmo ? ' quieto' : ''}">${html}</div>`;
    if (mesmo) { panel.scrollTop = y; for (const b of panel.querySelectorAll('[data-n]')) b.textContent = b.dataset.n; }
    else { panel.scrollTop = 0; countUp(panel); }
    painelDe = k;
  } else painelDe = '';
  panel.classList.toggle('on', on);
}
function miniHTML(I, side, hi) {
  const A = side === 'A', cls = cs => cs.length ? (hi && cs.some(c => c.r.includes(hi)) ? 'y' : 'f') : '';
  const row = k => { const a = I.cells.slice(k * 9, k * 9 + 9).map(cs => `<i class="${cls(cs)}"></i>`); if (A) a.reverse(); return a.join(''); };
  let mid = '';
  if (I.nI) { const il = I.ilh.map(cs => `<i class="il ${cls(cs)}"></i>`), sp = '<i class="n"></i>'.repeat(4); mid = A ? sp + il.reverse().join('') : il.join('') + sp; }
  const og = `<span class="og">${row(0)}${mid}${row(1)}</span>`;
  const sg = I.g.sslots.length || I.som.length ? `<span class="sgm">${sgrid(I.g).map(([r, c], k) => { const cs = I.som.filter(x => x.pos === k); return `<i class="${cs.length ? (hi && cs.some(x => x.r.includes(hi)) ? 'y' : 's') : ''}" style="grid-area:${r}/${c}"></i>`; }).join('')}${I.som.length > I.g.sslots.length ? `<b>+${I.som.length - I.g.sslots.length}</b>` : ''}</span>` : '';
  return `<span class="mini">${A ? og + sg : sg + og}</span>`;
}
function miniX(X, side, hi) {
  let h = '';
  for (let row = 0; row < 4; row++) for (let col = 0; col < 9; col++) { const p = row * 10 + (side === 'B' ? col : 8 - col), cs = X.cells[p];
    h += G.xpt[side].slots[p] ? `<i class="${cs.length ? (hi && cs.some(c => c.r.includes(hi)) ? 'y' : 'f') : ''}"></i>` : '<i class="n"></i>'; }
  return `<span class="mini"><span class="og">${h}</span></span>`;
}
function sgrid(g) {
  const xs = [...new Set(g.sslots.map(b => b[0].toFixed(3)))].sort((a, b) => a - b);
  return g.sslots.map(b => [Math.abs(b[1] - g.slots[0][1]) < Math.abs(b[1] - g.slots[9][1]) ? 1 : 2, xs.indexOf(b[0].toFixed(3)) + 1]);
}
const confBadge = I => I.all.length === 0 ? '' : I.prov === 0 ? '<span class="conf"><i></i>Posições conferidas · folha A3</span>' : I.prov === I.all.length ? '<span class="conf p"><i></i>Posições prováveis (ordem de chegada)</span>' : `<span class="conf p"><i></i>${I.all.length - I.prov} conferidas · ${I.prov} prováveis</span>`;
function tileHTML(cs, i, kind, I, RMp, extra = '') {
  if (!cs.length) return `<button type="button" class="tl e" data-add="1" style="--d:${90 + i * 10}ms" aria-label="Vaga livre: stagear aqui"></button>`;
  const c = cs[0], R = RMp.get(c.r[0]), mx = c.r.length > 1;
  const sub = cs.length > 1 ? `<small>×${cs.length}</small>` : !mx && R.N > 1 ? `<small>${nOf(R, c)}/${R.N}</small>` : mx ? '<small>mista</small>' : '';
  const L = lbl(c), sz = L.length > 8 ? ' xxl' : L.length > 6 ? ' xl' : L.length > 4 ? ' lg' : '';
  return `<button type="button" class="tl${kind === 's' ? ' sm' : ''}${c.conf === 'prov' ? ' pv' : ''}${FORA.has(c.id) ? ' fora' : ''}${sz}${extra}" data-code="${esc(c.r[0])}" data-k="${keyOf(c)}" style="--c:${I.color[c.r[0]]};--d:${90 + i * 10}ms" aria-label="${esc(lbl(c))}"><b>${esc(lbl(c))}</b>${sub}</button>`;
}
function renderPanel() {
  if (st.v === 'home' || st.v === 'falta' || (st.v === 'side' && verRotas && estreita())) { setPanel(''); return; }
  const RMp = routes(); FORA = foraDoLugar();
  if (st.v === 'side') {
    const t = sideStats(st.side); let li = '';
    for (let r = 1; r <= 7; r++) { const I = ruaInfo(st.side, r);
      li += `<li><button type="button" class="rr${ruaParada(st.side, r) ? ' pf' : ''}" data-r="${r}" style="--d:${50 + r * 25}ms" aria-label="Rua ${r}"><span class="rn">${r}</span>${miniHTML(I, st.side)}<span class="cnt"><b>${I.all.length}</b><small>${I.all.length === 1 ? 'gaiola' : 'gaiolas'}</small></span></button></li>`; }
    const X = xptInfo(st.side);
    li += `<li><button type="button" class="rr" data-x="1" style="--d:${50 + 8 * 25}ms" aria-label="XPT do ${SIDE[st.side]}"><span class="rn x">XPT</span>${miniX(X, st.side)}<span class="cnt"><b>${X.all.length}</b><small>${X.all.length === 1 ? 'gaiola' : 'gaiolas'}</small></span></button></li>`;
    setPanel(`<div class="stg"><div class="ltop"><span class="plate" style="font-size:30px">${SIDE[st.side]}</span><button type="button" class="vrot" data-rotas>${OLHO}<span>Ver rotas no mapa</span></button></div>
      <div class="kp"><div><b data-n="${t.arm}">0</b><span>${t.arm === 1 ? 'gaiola' : 'gaiolas'}</span></div><div><b data-n="${t.som}">0</b><span>na sombra</span></div><div><b data-n="${t.free}">0</b><span>vagas livres</span></div></div></div>
      <ol class="rl">${li}</ol>`);
    return;
  }
  if (st.v === 'xpt') {
    const X = xptInfo(st.side), B = st.side === 'B';
    let rows = '';
    for (let row = 0; row < 4; row++) {
      let cells = '', col = 0;
      while (col < 9) { const i = B ? col : 8 - col, p = row * 10 + i;
        if (G.xpt[st.side].slots[p]) { cells += tileHTML(X.cells[p], row * 9 + col, 'x', X, RMp); col++; continue; }
        let k = col; while (k < 9 && !G.xpt[st.side].slots[row * 10 + (B ? k : 8 - k)]) k++;
        const span = k - col, label = row === 1 ? 'carretilha do goleiro' : B && row === 3 ? 'reprocesso' : !B && row === 0 ? 'quadro' : '';
        cells += `<span class="xs${label === 'reprocesso' ? ' rp' : label === 'quadro' ? ' q' : label ? '' : ' n'}" style="grid-column:span ${span}">${label}</span>`; col = k; }
      rows += `<div class="xr"><em>X${row + 1}</em>${cells}</div>`;
    }
    setPanel(`<div class="stg"><div class="rtop"><div class="decal x"><small>&nbsp;</small><b>XPT</b></div><div><div class="ttl">${SIDE[st.side]}</div><div class="sub"><b data-n="${X.all.length}">0</b> gaiolas · ${X.cap - X.cells.filter(x => x.length).length} vagas livres</div></div></div>
      <div class="ends"><span>${B ? '◀ corredor' : '◀ esteira'}</span><span>${B ? 'esteira ▶' : 'corredor ▶'}</span></div>
      <div>${rows}</div>
      <button type="button" class="add" data-stage="x">${PLUS}Stagear no XPT</button></div>`);
    return;
  }
  if (st.v === 'rua') {
    const I = ruaInfo(st.side, st.r), A = st.side === 'A';
    const row = k => { const a = I.cells.slice(k * 9, k * 9 + 9).map((cs, i) => tileHTML(cs, k * 9 + i, 'r', I, RMp)); if (A) a.reverse(); return `<div class="rg">${a.join('')}</div>`; };
    let aisle;
    if (I.nI) { const il = I.ilh.map((cs, k) => tileHTML(cs, 20 + k, 'i', I, RMp)), car = '<span><em>carretilha</em></span>';
      aisle = A ? car + il.reverse().join('') : il.join('') + car; }
    else aisle = A ? '<span><em>carretilha</em></span>' + '<i></i>'.repeat(5) : '<i></i>'.repeat(5) + '<span><em>carretilha</em></span>';
    const D = diag(I); let dg = '';
    for (const c of I.all) { const f = FORA.get(c.id); if (f) dg += `<p class="o"><span><b>${esc(lbl(c))} fora do lugar</b>: ${esc(f.texto)}. Leve para lá.</span></p>`; }
    if (D.rep.length) dg += `<p><span><b>${D.rep.length} ${D.rep.length > 1 ? 'rotas repetidas' : 'rota repetida'}</b>: ${D.rep.slice(0, 4).map(([c, n]) => `${esc(c)} ×${n}`).join(', ')}${D.rep.length > 4 ? '…' : ''}</span></p>`;
    for (const [c, n] of D.noFil.slice(0, 2)) dg += `<p><span><b>${esc(c)}</b>: ${n} gaiolas e nenhuma na fileira</span></p>`;
    for (const c of D.mix) dg += `<p><span><b>Gaiola mista</b>: ${esc(lbl(c))} (${c.area === 'i' ? 'ilhota' : c.area === 's' ? 'sombra' : 'fileira'})</span></p>`;
    if (D.over > 0) dg += `<p class="r"><span><b>Sombra com ${I.som.length}</b>: o desenho tem ${I.g.sslots.length} ${I.g.sslots.length === 1 ? 'vaga' : 'vagas'}</span></p>`;
    const sg = sgrid(I.g), sombra = I.som.map((c, k) => tileHTML([c], 30 + k, 's', I, RMp, c.pos >= I.g.sslots.length ? ' ov' : '')).join('');
    setPanel(`<div class="stg"><div class="rtop"><div class="decal"><small>RUA</small><b>${st.r}</b></div><div><div class="ttl">${SIDE[st.side]}</div><div class="sub"><b data-n="${I.all.length}">0</b> ${I.all.length === 1 ? 'gaiola' : 'gaiolas'} · ${I.codes.length} ${I.codes.length === 1 ? 'rota' : 'rotas'}</div>${confBadge(I)}</div></div>
      <div class="ends"><span>${A ? '◀ esteira' : '◀ corredor'}</span><span>${A ? 'corredor ▶' : 'esteira ▶'}</span></div>
      <div>${row(0)}<div class="aisle">${aisle}</div>${row(1)}</div>
      <div class="slbl">Sombra da rua ${st.r}<span>${I.g.sslots.length ? `${I.som.length} de ${I.g.sslots.length}` : I.som.length ? `${I.som.length}` : ''}</span></div>
      ${I.som.length ? `<div class="sgr">${sombra}</div>` : `<p class="none">${I.g.sslots.length ? 'Sombra vazia.' : 'Esta rua não tem área de sombra desenhada.'}</p>`}
      ${dg ? `<div class="dg"><h4>Diagnóstico da rua</h4>${dg}</div>` : ''}
      <button type="button" class="add" data-stage="r">${PLUS}Stagear nesta rua</button>${chaveDeUso(st.side, st.r)}</div>`);
    return;
  }
  const R = RMp.get(st.code), list = R.N ? viewList(R) : [];
  if (!R.N) { setPanel(`<div class="stg"><div class="rc">${esc(R.code)}</div><div class="where"><span>${R.rua ? 'Rua ' + R.rua : 'XPT'}</span><span>${SIDE[R.side]}</span></div><p class="ok1">${CHECK}${R.cam.length ? `${R.cam.length} a caminho${daVaga(R) || ' da vaga'} · ${R.exp} ${R.exp === 1 ? 'chegou' : 'chegaram'}` : gaiolasProntas(R.code, R.exp, R.vagas)}</p></div>`); return; }
  if (!list.some(c => c.id === selId)) selId = list[0].id;               // a gaiola escolhida é sempre uma da tela (rua ou sombra)
  const sel = R.arm.find(c => c.id === selId);
  const tag = c => c.rua === 0 ? 'XPT' : c.area === 's' ? 'sombra' : c.area === 'i' ? 'ilhota' : 'fileira';
  const chain = R.arm.map((c, i) => `${i ? '<i class="lk"></i>' : ''}<button type="button" class="ck${c.area === 's' ? ' s' : c.area === 'i' ? ' i' : ''}${FORA.has(c.id) ? ' fo' : ''}${c.id === selId ? ' on' : ''}" data-id="${c.id}" style="--d:${130 + i * 55}ms" aria-label="Gaiola ${i + 1}, ${tag(c)}"><span class="cg">${CAGE}${R.N > 1 ? `<b>${i + 1}</b>` : ''}</span><span>${tag(c)}</span></button>`).join('');
  const place = R.rua === 0 ? 'XPT' : list[0].area === 's' ? `Sombra · rua ${R.rua}` : `Rua ${R.rua}`;
  const plates = `<div class="where"><span${st.v === 'som' || (R.rua && list[0].area === 's') ? ' class="y"' : ''}>${st.v === 'som' ? `Sombra · rua ${R.rua}` : place}</span><span>${SIDE[R.side]}</span>${R.N > 1 ? `<span class="y">${list.length} de ${R.N}</span>` : ''}</div>`;
  const fs = FORA.get(sel.id), foraNote = fs ? `<p class="foraP">${AVISO}<span><b>Fora do lugar.</b> ${esc(fs.texto)}: leve para lá.</span></p>` : '';
  const mixNote = (sel.r.length > 1 ? `<p class="mxn">Gaiola mista: <b>${esc(lbl(sel))}</b></p>` : '') + foraNote;
  const many = R.N > 1 ? `<button type="button" class="lnk" data-act="todas">Saíram as ${R.N} gaiolas</button>` : '';
  const chainCls = R.N >= 6 ? ' c5 c6' : R.N >= 4 ? ' c5' : '';
  if (st.v === 'route') {
    setPanel(`<div class="stg"><div class="rc">${esc(R.code)}</div>${plates}${prgHTML(R)}
      <div class="chain${chainCls}">${chain}</div>${mixNote}
      ${R.som.length && R.inRua.length && R.rua ? `<button type="button" class="cta y" data-act="som">${CURVE}Ver sombra</button>` : ''}
      <button type="button" class="cta h" data-act="baixa">${QR}Saiu para a vaga · ${tag(sel)}</button>${many}</div>`);
    return;
  }
  setPanel(`<div class="stg"><div class="rc">${esc(R.code)}</div>${plates}${prgHTML(R)}
    <div class="chain${chainCls}">${chain}</div>${mixNote}
    <button type="button" class="cta h" data-act="baixa">${QR}Saiu para a vaga · ${tag(sel)}</button>
    <button type="button" class="cta n" data-act="rota">Voltar para a rua ${R.rua}</button>${many}</div>`);
}
panel.addEventListener('click', e => {
  const rr = e.target.closest('.rr'); if (rr) { if (rr.dataset.x) go({v: 'xpt', side: st.side}); else go({v: 'rua', side: st.side, r: +rr.dataset.r}); return; }
  if (e.target.closest('[data-rotas]')) { trocarRotas(); return; }
  if (e.target.closest('[data-uso]')) { trocarUso(st.side, st.r); return; }
  const ad = e.target.closest('[data-add],[data-stage]'); if (ad) { if (st.v === 'xpt') { openCons('xpt'); return; } openStage(st.v === 'xpt' ? {side: st.side, rua: 0} : {side: st.side, rua: st.r}); return; }
  const tl = e.target.closest('.tl[data-code]'); if (tl) { const c = cageByKey(tl.dataset.k, tl.dataset.code); selId = c ? c.id : 0; go({v: 'route', code: tl.dataset.code}); return; }
  const ck = e.target.closest('.ck'); if (ck) { selId = +ck.dataset.id; const c = S.cages.find(x => x.id === selId), R = routes().get(st.code);
    if (c.area === 's' && st.v === 'route' && R.inRua.length) go({v: 'som', code: st.code}); else if (c.area !== 's' && st.v === 'som') go({v: 'route', code: st.code}); else { renderPanel(); peekCage(c); } return; }
  const a = e.target.closest('[data-act]'); if (!a || e.detail > 1) return;      // duplo clique: o segundo cairia na próxima gaiola
  if (a.dataset.act === 'som') go({v: 'som', code: st.code});
  if (a.dataset.act === 'rota') go({v: 'route', code: st.code});
  if (a.dataset.act === 'baixa') { const c = S.cages.find(x => x.id === selId); if (c) saidaAoVivo([c], st.code); }
  if (a.dataset.act === 'todas') { const R = routes().get(st.code); if (R && R.N) saidaAoVivo(R.arm.slice(), st.code); }
});
const cageByKey = (k, code) => S.cages.find(c => c.st === 'arm' && keyOf(c) === k && c.r.includes(code));
panel.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const rr = e.target.closest('.rr'); if (rr) setLit(st.side, rr.dataset.x ? 0 : +rr.dataset.r); else if (st.v === 'side') setLit();
  for (const x of cg.querySelectorAll('.peek')) x.classList.remove('peek');
  const tl = e.target.closest('.tl[data-k]'), c = tl && cageByKey(tl.dataset.k, tl.dataset.code); if (tl) { const sp = SPR.get(tl.dataset.k); if (sp) sp.classList.add('peek'); } if (!rr) MAPA4D.acender(c ? {id: c.id} : null);
});
panel.addEventListener('pointerleave', () => { setLit(); MAPA4D.acender(null); for (const x of cg.querySelectorAll('.peek')) x.classList.remove('peek'); });
