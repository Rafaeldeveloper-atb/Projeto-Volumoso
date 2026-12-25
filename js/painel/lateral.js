// Painel · painel lateral: lado, rua, XPT e rota, com os botões de saída para a vaga e de stagear.
// A ficha da rua é só a placa, um quadradinho por lugar e a sombra: colorido é a gaiola que está ali, claro com ✓ é a que já foi expedida e
// tracejado é lugar livre. Stagear, a rua fora de uso e o diagnóstico ficam atrás do botão ⋯, no canto.
'use strict';
// ================= painel =================
let selId = 0, painelDe = '', painelDia = '', maisDe = '', FORA = new Map();            // maisDe: a rua com o ⋯ aberto ('B3'); FORA: gaiolas fora do lugar (foraDoLugar, em estado.js)
const AVISO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.7 2.6 17a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 16.5v.5"/></svg>';
// O quadradinho que mudou (entrou, saiu ou foi desfeito) dá um pulo e acende em amarelo na hora do bip. Se a ficha se redesenha no meio, a luz
// continua de onde estava.
const PULO = [[.7, 0], [1.22, 5, .25], [1, 4, .45], [1, 4, .85], [1, 0]].map(([k, luz, offset]) => Object.assign({boxShadow: `0 0 0 ${luz}px ${luz ? '#FFD200' : 'rgba(255,210,0,0)'}`, zIndex: 2}, RM ? {} : {transform: `scale(${k})`}, offset ? {offset} : {})), LUZ = 2200;
const acesos = new Map(), quadradinhos = () => [...panel.querySelectorAll('.tl[data-p]')];      // acesos: lugar → quando mudou
function acenderMudancas(antes) {                                      // antes: o que havia em cada lugar. Lugar que nem estava na ficha (a ilhota vazia) era lugar vazio
  const agora = performance.now();
  for (const e of quadradinhos()) {
    const k = e.dataset.p; if (antes && (antes.get(k) || '') !== e.dataset.s) acesos.set(k, agora);
    const t = acesos.get(k); if (t === undefined) continue; if (agora - t > LUZ) { acesos.delete(k); continue; }
    if (e.animate) e.animate(PULO, {duration: LUZ, easing: 'ease-out'}).currentTime = agora - t;
  }
}
// Redesenhar o mesmo lugar (um bip de outro aparelho, outra gaiola escolhida) não volta ao topo nem repete as animações.
function setPanel(html) {
  const on = !!html; document.body.classList.toggle('pon', on);
  if (on) {
    const k = JSON.stringify([st.v, st.side, st.r, st.code]), aberto = panel.classList.contains('on'), mesmo = k === painelDe && aberto, y = panel.scrollTop, alto = panel.offsetHeight, antes = painelDia === S.dia ? new Map(quadradinhos().map(e => [e.dataset.p, e.dataset.s])) : null;      // o dia que acabou de carregar não é novidade
    const foco = mesmo && panel.contains(document.activeElement) && [...document.activeElement.attributes].find(a => /^data-(p|r|x|id|act|uso|mais|stage|rotas)$/.test(a.name));
    panel.innerHTML = `<div class="pc${mesmo ? ' quieto' : ''}">${html}</div>`;
    if (foco) { const b = panel.querySelector(`[${foco.name}="${foco.value}"]`); if (b) b.focus({preventScroll: true}); }      // quem anda pelo teclado não perde o lugar a cada bip
    if (mesmo) { panel.scrollTop = y; for (const b of panel.querySelectorAll('[data-n]')) b.textContent = b.dataset.n; acenderMudancas(antes); }
    else { panel.scrollTop = 0; acesos.clear(); countUp(panel); }
    if (aberto && !RM && panel.animate && panel.offsetHeight !== alto) {      // o cartão cresce ou encolhe até a altura nova
      panel.classList.add('cresce'); panel.animate([{height: alto + 'px'}, {height: panel.offsetHeight + 'px'}], {duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)'}).onfinish = () => panel.classList.remove('cresce');
    }
    painelDe = k; painelDia = S.dia;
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
/** As gaiolas de uma rua (0: o XPT) que já foram expedidas hoje: quantas, quantas da sombra e, em cada lugar, a última que saiu dele. */
function jaForam(side, r) {
  const l = S.cages.filter(c => c.st !== 'arm' && c.side === side && c.rua === r).sort((a, b) => a.seq - b.seq);
  return {n: l.length, som: l.filter(c => c.area === 's').length, em: new Map(l.map(c => [c.area + c.pos, c]))};
}
/** Já saiu gaiola da rua, do XPT ou da rota (R) que está aberta, e ainda há o que expedir? É quando a ficha diz "Faltam N" e, no mapa 4D, as da sombra que faltam piscam. */
const emExpedicao = R => (R ? R.N > 0 && R.cam.length + R.exp > 0 : (st.v === 'rua' || st.v === 'xpt') && jaForam(st.side, st.r || 0).n > 0);
/** Ao lado da placa: quantas gaiolas há e, depois da primeira saída, quantas faltam e quantas já foram. */
function contaHTML(n, foram, outra) {
  const falta = n ? `<span class="y">Falta${n > 1 ? 'm' : ''} ${gaiolasTxt(n)}</span><span class="ja">${CHECK}${foram} expedida${foram > 1 ? 's' : ''}</span>` : `<span class="ja">${CHECK}Tudo expedido · ${gaiolasTxt(foram)}</span>`;
  return foram ? `<div class="where">${falta}</div>` : `<div class="sub"><b data-n="${n}">0</b> ${n === 1 ? 'gaiola' : 'gaiolas'} · ${outra}</div>`;
}
/** Um quadradinho. cs: as gaiolas deste lugar ('r3', 'i0', 's1', 'x12'); foi: a última que saiu dele hoje. */
function tileHTML(cs, i, lugar, I, RMp, foi, extra = '') {
  const onde = `data-p="${lugar}" style="--d:${90 + i * 10}ms`;
  if (!cs.length && !foi) return `<button type="button" class="tl e" data-add="1" data-s="" ${onde}" aria-label="Vaga livre: stagear aqui"></button>`;
  const c = cs[0] || foi, L = lbl(c), sz = (lugar[0] === 's' ? ' sm' : '') + (L.length > 8 ? ' xxl' : L.length > 6 ? ' xl' : L.length > 4 ? ' lg' : ''), qual = `data-code="${esc(c.r[0])}" data-k="${keyOf(c)}"`;
  if (!cs.length) return `<button type="button" class="tl e foi${sz}" ${qual} data-s="foi ${esc(L)}" ${onde}" aria-label="${esc(L)}, expedida"><b>${esc(L)}</b>${CHECK}</button>`;
  const R = RMp.get(c.r[0]), mx = c.r.length > 1, sub = cs.length > 1 ? `<small>×${cs.length}</small>` : !mx && R.N > 1 ? `<small>${nOf(R, c)}/${R.N}</small>` : mx ? '<small>mista</small>' : '';
  return `<button type="button" class="tl${FORA.has(c.id) ? ' fora' : ''}${sz}${extra}" ${qual} data-s="${esc(cs.map(lbl).join())}" ${onde};--c:${I.color[c.r[0]]}" aria-label="${esc(L)}"><b>${esc(L)}</b>${sub}</button>`;
}
/** As letras que estão na rua, ao lado dos quadradinhos dela, como uma célula de planilha: uma só ocupa a célula toda; até três, uma por linha; daí em
 *  diante, três à esquerda e o resto à direita (passou de seis: "+N"). Em laranja, a que só está ali por gaiola fora do lugar, como no mapa. */
function letrasHTML(letras) {
  const l = letras.length > 6 ? [...letras.slice(0, 5), ['+' + (letras.length - 5), letras.slice(5).some(x => x[1])]] : letras, dois = l.length > 3;
  return `<span class="lts">${l.map(([x, fora], i) => { const n = !dois ? l.length : i < 3 ? 3 : l.length - 3; return `<b${fora ? ' class="f"' : ''} style="--l:${6 / n};--f:${Math.round(Math.min([0, dois ? 20 : 27, dois ? 17 : 21, 15][n], (dois ? 54 : 114) / x.length))}px">${esc(x)}</b>`; }).join('')}</span>`;
}
/** O ⋯ do canto da ficha: o que não é a rua em si. */
const maisHTML = (r, dg) => { const on = maisDe === st.side + r; return `<button type="button" class="mais" data-mais aria-haspopup="true" aria-expanded="${on}" aria-label="Mais opções da rua ${r}"><i></i><i></i><i></i></button>
  <div class="mm"${on ? '' : ' hidden'}><button type="button" class="add" data-stage="r">${PLUS}Stagear nesta rua</button>${chaveDeUso(st.side, r)}${dg ? `<div class="dg"><h4>Diagnóstico da rua</h4>${dg}</div>` : ''}</div>`; };
function abrirMais(on) { maisDe = on ? st.side + st.r : ''; const b = panel.querySelector('.mais'); if (!b) return; b.setAttribute('aria-expanded', String(on)); b.nextElementSibling.hidden = !on; }
function renderPanel() {
  if (st.v !== 'rua' || maisDe !== st.side + st.r) maisDe = '';
  if (st.v === 'home' || st.v === 'falta' || (st.v === 'side' && verRotas && estreita())) { setPanel(''); return; }
  const RMp = routes(); FORA = foraDoLugar();
  if (st.v === 'side') {
    const t = sideStats(st.side); let li = '';
    for (let r = 1; r <= 7; r++) { const I = ruaInfo(st.side, r), letras = letrasDa(st.side, r, FORA);
      li += `<li><button type="button" class="rr${ruaParada(st.side, r) ? ' pf' : ''}" data-r="${r}" style="--d:${50 + r * 25}ms" aria-label="Rua ${r}${letras.length ? ': ' + letras.map(x => esc(x[0])).join(', ') : ''}"><span class="rn">${r}</span>${miniHTML(I, st.side)}${letrasHTML(letras)}<span class="cnt"><b>${I.all.length}</b><small>${I.all.length === 1 ? 'gaiola' : 'gaiolas'}</small></span></button></li>`; }
    const X = xptInfo(st.side);
    li += `<li><button type="button" class="rr" data-x="1" style="--d:${50 + 8 * 25}ms" aria-label="XPT do ${SIDE[st.side]}"><span class="rn x">XPT</span>${miniX(X, st.side)}<span class="lts"></span><span class="cnt"><b>${X.all.length}</b><small>${X.all.length === 1 ? 'gaiola' : 'gaiolas'}</small></span></button></li>`;
    setPanel(`<div class="stg"><div class="ltop"><span class="plate" style="font-size:30px">${SIDE[st.side]}</span><button type="button" class="vrot" data-rotas>${OLHO}<span>Ver rotas no mapa</span></button></div>
      <div class="kp"><div><b data-n="${t.arm}">0</b><span>${t.arm === 1 ? 'gaiola' : 'gaiolas'}</span></div><div><b data-n="${t.som}">0</b><span>na sombra</span></div><div><b data-n="${t.free}">0</b><span>vagas livres</span></div></div></div>
      <ol class="rl">${li}</ol>`);
    return;
  }
  if (st.v === 'xpt') {
    const X = xptInfo(st.side), B = st.side === 'B', foi = jaForam(st.side, 0);
    let rows = '';
    for (let row = 0; row < 4; row++) {
      let cells = '', col = 0;
      while (col < 9) { const i = B ? col : 8 - col, p = row * 10 + i;
        if (G.xpt[st.side].slots[p]) { cells += tileHTML(X.cells[p], row * 9 + col, 'x' + p, X, RMp, foi.em.get('x' + p)); col++; continue; }
        let k = col; while (k < 9 && !G.xpt[st.side].slots[row * 10 + (B ? k : 8 - k)]) k++;
        const span = k - col, label = row === 1 ? 'carretilha do goleiro' : B && row === 3 ? 'reprocesso' : !B && row === 0 ? 'quadro' : '';
        cells += `<span class="xs${label === 'reprocesso' ? ' rp' : label === 'quadro' ? ' q' : label ? '' : ' n'}" style="grid-column:span ${span}">${label}</span>`; col = k; }
      rows += `<div class="xr"><em>X${row + 1}</em>${cells}</div>`;
    }
    setPanel(`<div class="stg"><div class="rtop"><div class="decal x"><small>&nbsp;</small><b>XPT</b></div><div><div class="ttl">${SIDE[st.side]}</div>${contaHTML(X.all.length, foi.n, `${X.cap - X.cells.filter(x => x.length).length} vagas livres`)}</div></div>
      <div class="ends"><span>${B ? '◀ corredor' : '◀ esteira'}</span><span>${B ? 'esteira ▶' : 'corredor ▶'}</span></div>
      <div>${rows}</div></div>`);
    return;
  }
  if (st.v === 'rua') {
    const I = ruaInfo(st.side, st.r), A = st.side === 'A', foi = jaForam(st.side, st.r), um = (cs, i, lugar, extra) => tileHTML(cs, i, lugar, I, RMp, foi.em.get(lugar), extra);
    const row = k => { const a = I.cells.slice(k * 9, k * 9 + 9).map((cs, i) => um(cs, k * 9 + i, 'r' + (k * 9 + i))); if (A) a.reverse(); return `<div class="rg">${a.join('')}</div>`; };
    let aisle;
    if (I.nI || I.ilh.some((_, k) => foi.em.has('i' + k))) { const il = I.ilh.map((cs, k) => um(cs, 20 + k, 'i' + k)), car = '<span><em>carretilha</em></span>';
      aisle = A ? car + il.reverse().join('') : il.join('') + car; }
    else aisle = A ? '<span><em>carretilha</em></span>' + '<i></i>'.repeat(5) : '<i></i>'.repeat(5) + '<span><em>carretilha</em></span>';
    const D = diag(I); let dg = '';
    for (const c of I.all) { const f = FORA.get(c.id); if (f) dg += `<p class="o"><span><b>${esc(lbl(c))} fora do lugar</b>: ${esc(f.texto)}. Leve para lá.</span></p>`; }
    if (D.rep.length) dg += `<p><span><b>${D.rep.length} ${D.rep.length > 1 ? 'rotas repetidas' : 'rota repetida'}</b>: ${D.rep.slice(0, 4).map(([c, n]) => `${esc(c)} ×${n}`).join(', ')}${D.rep.length > 4 ? '…' : ''}</span></p>`;
    for (const [c, n] of D.noFil.slice(0, 2)) dg += `<p><span><b>${esc(c)}</b>: ${n} gaiolas e nenhuma na fileira</span></p>`;
    for (const c of D.mix) dg += `<p><span><b>Gaiola mista</b>: ${esc(lbl(c))} (${c.area === 'i' ? 'ilhota' : c.area === 's' ? 'sombra' : 'fileira'})</span></p>`;
    if (D.over > 0) dg += `<p class="r"><span><b>Sombra com ${I.som.length}</b>: o desenho tem ${I.g.sslots.length} ${I.g.sslots.length === 1 ? 'vaga' : 'vagas'}</span></p>`;
    // a sombra: os lugares do desenho e, contornadas, as gaiolas que passaram dele
    const n = I.g.sslots.length, sombra = Array.from({length: Math.max(n, ...I.som.map(c => c.pos + 1))}, (_, k) => [I.som.filter(c => c.pos === k), k]).filter(([cs, k]) => k < n || cs.length).map(([cs, k]) => um(cs, 30 + k, 's' + k, k < n ? '' : ' ov')).join('');
    const naSombra = foi.n && (I.nS || foi.som) ? [I.nS ? `falta${I.nS > 1 ? 'm' : ''} ${I.nS}` : '', foi.som ? `${foi.som} expedida${foi.som > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') : `${I.nS}${n ? ` de ${n}` : ''}`;
    setPanel(`<div class="stg"><div class="rtop"><div class="decal"><small>RUA</small><b>${st.r}</b></div><div><div class="ttl">${SIDE[st.side]}${ruaParada(st.side, st.r) ? '<small>fora de uso</small>' : ''}</div>${contaHTML(I.all.length, foi.n, `${I.codes.length} ${I.codes.length === 1 ? 'rota' : 'rotas'}`)}</div>${maisHTML(st.r, dg)}</div>
      <div class="ends"><span>${A ? '◀ esteira' : '◀ corredor'}</span><span>${A ? 'corredor ▶' : 'esteira ▶'}</span></div>
      <div>${row(0)}<div class="aisle">${aisle}</div>${row(1)}</div>
      ${sombra ? `<div class="slbl">Sombra da rua ${st.r}<span>${naSombra}</span></div><div class="sgr">${sombra}</div>` : ''}</div>`);
    return;
  }
  const R = RMp.get(st.code), list = R.N ? viewList(R) : [];
  if (!R.N) { setPanel(`<div class="stg"><div class="rc">${esc(R.code)}</div><div class="where"><span>${R.rua ? 'Rua ' + R.rua : 'XPT'}</span><span>${SIDE[R.side]}</span></div><p class="ok1">${CHECK}${R.cam.length ? `${R.cam.length} a caminho${daVaga(R) || ' da vaga'} · ${R.exp} ${R.exp === 1 ? 'chegou' : 'chegaram'}` : gaiolasProntas(R.code, R.exp, R.vagas)}</p></div>`); return; }
  if (!list.some(c => c.id === selId)) selId = list[0].id;               // a gaiola escolhida é sempre uma da tela (rua ou sombra)
  MAPA4D.mostrar();                                                    // no 4D ela acende em branco, no meio das outras da rota
  const sel = R.arm.find(c => c.id === selId);
  const tag = c => c.rua === 0 ? 'XPT' : c.area === 's' ? 'sombra' : c.area === 'i' ? 'ilhota' : 'fileira';
  const chain = R.arm.map((c, i) => `${i ? '<i class="lk"></i>' : ''}<button type="button" class="ck${c.area === 's' ? ' s' : c.area === 'i' ? ' i' : ''}${FORA.has(c.id) ? ' fo' : ''}${c.id === selId ? ' on' : ''}" data-id="${c.id}" style="--d:${130 + i * 55}ms" aria-label="Gaiola ${i + 1}, ${tag(c)}"><span class="cg">${CAGE}${R.N > 1 ? `<b>${i + 1}</b>` : ''}</span><span>${tag(c)}</span></button>`).join('');
  const place = R.rua === 0 ? 'XPT' : list[0].area === 's' ? `Sombra · rua ${R.rua}` : `Rua ${R.rua}`;
  const plates = `<div class="where"><span${st.v === 'som' || (R.rua && list[0].area === 's') ? ' class="y"' : ''}>${st.v === 'som' ? `Sombra · rua ${R.rua}` : place}</span><span>${SIDE[R.side]}</span>${R.N > 1 ? `<span class="y">${list.length < R.N ? `${list.length} das ` : ''}${R.N} gaiolas</span>` : ''}</div>`;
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
  if (e.target.closest('[data-mais]')) { abrirMais(!maisDe); return; }
  if (e.target.closest('[data-uso]')) { trocarUso(st.side, st.r); return; }
  if (maisDe) abrirMais(false);
  if (e.target.closest('[data-add],[data-stage]')) { if (st.v === 'xpt') openCons('xpt'); else openStage({side: st.side, rua: st.r}); return; }
  const tl = e.target.closest('.tl[data-code]'); if (tl) { const c = !tl.classList.contains('foi') && cageByKey(tl.dataset.k, tl.dataset.code); if (c) abrirGaiola(c); else { selId = 0; abrirLugar({v: 'route', code: tl.dataset.code}); } return; }
  const ck = e.target.closest('.ck'); if (ck) { const c = S.cages.find(x => x.id === +ck.dataset.id), antes = st; abrirGaiola(c); if (st === antes) peekCage(c); return; }
  const a = e.target.closest('[data-act]'); if (!a || e.detail > 1) return;      // duplo clique: o segundo cairia na próxima gaiola
  if (a.dataset.act === 'som') abrirLugar({v: 'som', code: st.code});
  if (a.dataset.act === 'rota') abrirLugar({v: 'route', code: st.code});
  if (a.dataset.act === 'baixa') { const c = S.cages.find(x => x.id === selId); if (c) saidaAoVivo([c], st.code); }
  if (a.dataset.act === 'todas') { const R = routes().get(st.code); if (R && R.N) saidaAoVivo(R.arm.slice(), st.code); }
});
const cageByKey = (k, code) => S.cages.find(c => c.st === 'arm' && keyOf(c) === k && c.r.includes(code));
panel.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const rr = e.target.closest('.rr'); if (rr) setLit(st.side, rr.dataset.x ? 0 : +rr.dataset.r); else if (st.v === 'side') setLit();
  for (const x of cg.querySelectorAll('.peek')) x.classList.remove('peek');
  const tl = e.target.closest('.tl[data-k]'), c = tl && cageByKey(tl.dataset.k, tl.dataset.code); if (c) { const sp = SPR.get(tl.dataset.k); if (sp) sp.classList.add('peek'); } if (!rr) MAPA4D.acender(c ? {id: c.id} : null);
});
addEventListener('pointerdown', e => { if (maisDe && !panel.contains(e.target)) abrirMais(false); });
addEventListener('blur', () => { if (maisDe) abrirMais(false); });      // tocar no mapa 4D (outra página, dentro desta) também fecha o ⋯
panel.addEventListener('pointerleave', () => { setLit(); MAPA4D.acender(null); for (const x of cg.querySelectorAll('.peek')) x.classList.remove('peek'); });
