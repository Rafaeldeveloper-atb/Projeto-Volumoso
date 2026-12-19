// Painel · Ver tudo: as rotas do dia por lado, a expedir ou expedidas, e o CSV para abrir no Excel.
'use strict';
const BAIXAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 20h16"/></svg>';

// ================= ver tudo =================
let sortBy = 'B';
function openTudo() { $('#tudo').hidden = false; $('#tudoB').classList.remove('quieto'); drawTudo(); syncHash(); setTimeout(() => { const x = $('#tudo .xb'); if (x) x.focus(); }, 30); }
function closeTudo() { $('#tudo').hidden = true; syncHash(); }
function drawTudo() {
  const all = [...routes().values()], live = all.filter(R => R.N), arm = S.cages.filter(c => c.st === 'arm').length;
  const ord = (a, b) => (a.rua === 0) - (b.rua === 0) || a.rua - b.rua || byCode(a.code, b.code);
  let groups;
  if (sortBy === 'A' || sortBy === 'B') { const o = sortBy, p = o === 'A' ? 'B' : 'A';
    groups = [[`${SIDE[o]} · ruas`, live.filter(x => x.side === o && x.rua)], [`XPT · ${SIDE[o]}`, live.filter(x => x.side === o && !x.rua)],
      [`${SIDE[p]} · ruas`, live.filter(x => x.side === p && x.rua)], [`XPT · ${SIDE[p]}`, live.filter(x => x.side === p && !x.rua)]].map(([t, l]) => [t, l.sort(ord)]); }
  else if (sortBy === 'pend') groups = [['A expedir', live.slice().sort((a, b) => b.N - a.N || ord(a, b))]];
  else { const quando = R => Math.max(R.last, ...R.cam.map(c => c.ts || 0));            // saiu agora (a caminho) ou chegou agora
    groups = [['Expedidas agora', all.filter(x => x.exp || x.cam.length).sort((a, b) => quando(b) - quando(a))]]; }
  let d = 0;
  const tile = R => `<button type="button" class="tile${R.N ? '' : ' gone'}" data-code="${esc(R.code)}" style="--d:${Math.min(d++, 24) * 22}ms"><span class="tc">${esc(R.code)}</span>${R.rua ? miniHTML(ruaInfo(R.side, R.rua), R.side, R.code) : miniX(xptInfo(R.side), R.side, R.code)}<span class="tw">${R.rua ? 'Rua ' + R.rua : 'XPT'} · ${SIDE[R.side]}</span><span class="tags">${R.N ? `<span>${R.N} ${R.N > 1 ? 'gaiolas' : 'gaiola'}</span>` : '<span>nenhuma no stage</span>'}${R.som.length ? `<span class="s">${R.som.length} na sombra</span>` : ''}${R.arm.some(c => c.r.length > 1) ? '<span class="m">mista</span>' : ''}${R.cam.length ? `<span class="c">${R.cam.length} a caminho</span>` : ''}${R.exp ? `<span class="x">${R.exp} ${R.exp > 1 ? 'chegaram' : 'chegou'}</span>` : ''}</span></button>`;
  const body = groups.filter(g => g[1].length).map(([t, l]) => `<h3 class="grp">${esc(t)} · ${l.length}</h3><div class="tiles">${l.map(tile).join('')}</div>`).join('')
    || `<div class="empty">${sortBy === 'exp' ? 'Nenhuma gaiola saiu ainda. Quando você der baixa, ela aparece aqui.' : 'Nenhuma gaiola no stage agora.'}<button type="button" class="haz" data-scan>${QR}Abrir o coletor</button></div>`;
  $('#tudoB').innerHTML = `<div class="shd"><span class="plate">Ver tudo</span><span class="sum">${live.length} ${live.length === 1 ? 'rota' : 'rotas'} · ${arm} ${arm === 1 ? 'gaiola' : 'gaiolas'} no stage · ao vivo · dia ${fmtDia(S.dia)}</span><button type="button" class="csv" data-csv>${BAIXAR}<span>Baixar CSV</span></button><button type="button" class="xb" aria-label="Fechar">×</button></div>
    <div class="tabs" role="group" aria-label="Ordenar">${[['A', 'Lado A'], ['B', 'Lado B'], ['pend', 'A expedir'], ['exp', 'Expedidas']].map(([k, t]) => `<button type="button" data-sort="${k}" aria-pressed="${sortBy === k}">${t}</button>`).join('')}</div>${body}`;
}
$('#tudo').addEventListener('click', e => {
  if (e.target === $('#tudo') || e.target.closest('.xb')) { closeTudo(); return; }
  const sb = e.target.closest('[data-sort]'); if (sb) { sortBy = sb.dataset.sort; drawTudo(); return; }
  if (e.target.closest('[data-scan]')) { closeTudo(); abrirConectar(); return; }
  if (e.target.closest('[data-csv]')) { baixarCSV(); return; }
  const t = e.target.closest('.tile'); if (t) { closeTudo(); selId = 0; go({v: 'route', code: t.dataset.code}); }
});
$('#bTudo').onclick = openTudo;

// ---------- CSV: uma linha por rota, separado por ponto e vírgula (abre direto no Excel em português) ----------
function baixarCSV() {
  const linhas = [['Rota', 'Lado', 'Local', 'Gaiolas no stage', 'Na sombra', 'A caminho da vaga', 'Chegaram na vaga']];
  const rotas = [...routes().values()].filter(R => R.N || R.cam.length || R.exp)
    .sort((a, b) => (a.side < b.side ? 1 : a.side > b.side ? -1 : 0) || a.rua - b.rua || byCode(a.code, b.code));
  for (const R of rotas) linhas.push([R.code, SIDE[R.side] || '', R.rua ? 'Rua ' + R.rua : 'XPT', R.N, R.som.length, R.cam.length, R.exp]);
  const campo = v => /[";\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const texto = '\uFEFF' + linhas.map(l => l.map(campo).join(';')).join('\r\n') + '\r\n';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], {type: 'text/csv;charset=utf-8'}));
  a.download = `volumoso-${S.dia || 'hoje'}.csv`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`CSV baixado: ${rotas.length} ${rotas.length === 1 ? 'rota' : 'rotas'}`);
}
