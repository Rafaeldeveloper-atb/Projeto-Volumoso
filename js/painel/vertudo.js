// Painel · Ver tudo: as rotas do dia por lado, a expedir ou expedidas, com a vaga de cada uma e o que falta chegar nela,
// e a planilha do Excel com o retrato do sistema.
'use strict';
const BAIXAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>';

// ================= ver tudo =================
let sortBy = 'B';
function openTudo() { $('#tudo').hidden = false; $('#tudoB').classList.remove('quieto'); drawTudo(); syncHash(); setTimeout(() => { const x = $('#tudo .xb'); if (x) x.focus(); }, 30); }
function closeTudo() { $('#tudo').hidden = true; syncHash(); }
function drawTudo() {
  const all = [...routes().values()], live = all.filter(R => R.N), arm = S.cages.filter(c => c.st === 'arm').length, fora = foraDoLugar();
  const ord = (a, b) => (a.rua === 0) - (b.rua === 0) || a.rua - b.rua || byCode(a.code, b.code);
  let groups;
  if (sortBy === 'A' || sortBy === 'B') { const o = sortBy, p = o === 'A' ? 'B' : 'A';
    groups = [[`${SIDE[o]} · ruas`, live.filter(x => x.side === o && x.rua)], [`XPT · ${SIDE[o]}`, live.filter(x => x.side === o && !x.rua)],
      [`${SIDE[p]} · ruas`, live.filter(x => x.side === p && x.rua)], [`XPT · ${SIDE[p]}`, live.filter(x => x.side === p && !x.rua)]].map(([t, l]) => [t, l.sort(ord)]); }
  else if (sortBy === 'pend') groups = [['A expedir', live.slice().sort((a, b) => b.N - a.N || ord(a, b))]];
  else { const quando = R => Math.max(R.last, ...R.cam.map(c => c.ts || 0));            // saiu agora (a caminho) ou chegou agora
    groups = [['Expedidas agora', all.filter(x => x.exp || x.cam.length).sort((a, b) => quando(b) - quando(a))]]; }
  let d = 0;
  // etiquetas da rota: onde está cada gaiola dela e a vaga para onde vai (a vaga aparece assim que a primeira chega)
  const etiquetas = R => [
    R.N ? `<span>${gaiolasTxt(R.N)} no stage</span>` : '<span>nenhuma no stage</span>',
    R.som.length ? `<span class="s">${R.som.length < R.N ? R.som.length + ' ' : ''}na sombra</span>` : '',
    R.arm.some(c => c.r.length > 1) ? '<span class="m">mista</span>' : '',
    R.arm.some(c => fora.has(c.id)) ? '<span class="o">fora do lugar</span>' : '',
    R.cam.length ? `<span class="c">${R.cam.length} a caminho${daVaga(R)}</span>` : '',
    ...[...R.naVaga].sort((a, b) => a[0] - b[0]).map(([v, n]) => `<span class="x">${v ? `${n} na vaga ${v}` : `${n} ${n > 1 ? 'chegaram' : 'chegou'}`}</span>`)].join('');
  // o que falta chegar (ou "completa"), assim que a primeira gaiola da rota chega na vaga
  const falta = R => { const p = progressoDe(R); return !R.exp ? '' : p.faltam ? `<span class="tf">${p.faltam === 1 ? 'Falta 1 gaiola' : `Faltam ${p.faltam} gaiolas`}${paraVaga(R)}</span>` : `<span class="tf ok">${CHECK}${esc(gaiolasProntas(R.code, p.total, R.vagas))}</span>`; };
  const tile = R => `<button type="button" class="tile${R.N ? '' : ' gone'}" data-code="${esc(R.code)}" style="--d:${Math.min(d++, 24) * 22}ms"><span class="tc">${esc(R.code)}</span>${R.rua ? miniHTML(ruaInfo(R.side, R.rua), R.side, R.code) : miniX(xptInfo(R.side), R.side, R.code)}<span class="tw">${R.rua ? 'Rua ' + R.rua : 'XPT'} · ${SIDE[R.side]}${R.vagas.length ? ` <b>→ ${eVagas(R)}</b>` : ''}</span><span class="tags">${etiquetas(R)}</span>${falta(R)}</button>`;
  const body = groups.filter(g => g[1].length).map(([t, l]) => `<h3 class="grp">${esc(t)} · ${l.length}</h3><div class="tiles">${l.map(tile).join('')}</div>`).join('')
    || `<div class="empty">${sortBy === 'exp' ? 'Nenhuma gaiola saiu ainda. Quando você der baixa, ela aparece aqui.' : 'Nenhuma gaiola no stage agora.'}<button type="button" class="haz" data-scan>${QR}Abrir o coletor</button></div>`;
  $('#tudoB').innerHTML = `<div class="shd"><span class="plate">Ver tudo</span><span class="sum">${live.length} ${live.length === 1 ? 'rota' : 'rotas'} · ${arm} ${arm === 1 ? 'gaiola' : 'gaiolas'} no stage · ao vivo · dia ${fmtDia(S.dia)}</span><button type="button" class="csv nm" data-mapa>${NO_MAPA}<span>Ver no mapa</span></button><button type="button" class="csv" data-planilha>${BAIXAR}<span>Baixar planilha</span></button><button type="button" class="xb" aria-label="Fechar">×</button></div>
    <div class="tabs" role="group" aria-label="Ordenar">${[['A', 'Lado A'], ['B', 'Lado B'], ['pend', 'A expedir'], ['exp', 'Expedidas']].map(([k, t]) => `<button type="button" data-sort="${k}" aria-pressed="${sortBy === k}">${t}</button>`).join('')}</div>${body}`;
}
$('#tudo').addEventListener('click', e => {
  if (e.target === $('#tudo') || e.target.closest('.xb')) { closeTudo(); return; }
  const sb = e.target.closest('[data-sort]'); if (sb) { sortBy = sb.dataset.sort; drawTudo(); return; }
  if (e.target.closest('[data-scan]')) { closeTudo(); abrirConectar(); return; }
  if (e.target.closest('[data-mapa]')) { verNoMapa('tudo'); return; }
  if (e.target.closest('[data-planilha]')) { baixarPlanilha(); return; }
  const t = e.target.closest('.tile'); if (t) { closeTudo(); selId = 0; go({v: 'route', code: t.dataset.code}); }
});
$('#bTudo').onclick = openTudo;
