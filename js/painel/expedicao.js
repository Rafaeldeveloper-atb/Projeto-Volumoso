// Painel · Expedição: as gaiolas a caminho da vaga (com o botão Chegou) e como está cada rota.
// Filtro em dois passos: a letra da rota (VC, VJ…) e depois a rota (VC6). Os botões saem sozinhos do que está na tela, sempre em ordem.
'use strict';
let expTab = 'and', expFam = '', expRota = '';
const familia = code => code.replace(/\d+$/, '');
const porRota = (a, b) => byCode(familia(a), familia(b)) || byCode(a, b);
function atualizarExpN() {
  const n = S ? S.cages.filter(c => c.st === 'cam').length + SEM.filter(c => c.st === 'cam').length : 0, b = $('#expN');
  b.hidden = !n; b.textContent = n;
}
function abrirExped() { $('#exped').hidden = false; $('#expB').classList.remove('quieto'); drawExped(); setTimeout(() => { const x = $('#exped .xb'); if (x) x.focus(); }, 30); }
function botoes(rotulo, dado, itens, atual, todos) {
  return `<div class="filtro"><span class="fl">${rotulo}</span><div class="tabs fam" role="group" aria-label="${rotulo}">${[''].concat(itens).map(v => `<button type="button" data-${dado}="${esc(v)}" aria-pressed="${atual === v}">${v ? esc(v) : todos}</button>`).join('')}</div></div>`;
}
function drawExped() {
  const all = [...routes().values()];
  const todasCam = S.cages.filter(c => c.st === 'cam').concat(SEM.filter(c => c.st === 'cam'));
  const andam = all.filter(R => R.cam.length || (R.exp && R.N));          // a rota que chegou inteira já foi: fica só em "Todas as rotas"
  const rotas = expTab === 'and' ? andam : all.filter(R => R.N || R.cam.length || R.exp);
  const codigos = [...new Set(rotas.map(R => R.code).concat(...todasCam.map(c => c.r)))].sort(porRota);   // gaiola mista: todas as rotas dela
  const fams = [...new Set(codigos.map(familia))];
  if (fams.indexOf(expFam) < 0) expFam = '';                                // a letra filtrada saiu da tela: volta para todas
  const famRota = expFam || (fams.length === 1 ? fams[0] : '');
  const daFam = codigos.filter(c => familia(c) === famRota);
  if (daFam.indexOf(expRota) < 0) expRota = '';
  const vale = code => expRota ? code === expRota : !expFam || familia(code) === expFam;
  const rotaDe = c => c.r.find(vale) || c.r[0];
  const cam = todasCam.filter(c => c.r.some(vale)).sort((a, b) => porRota(rotaDe(a), rotaDe(b)) || a.ts - b.ts);
  const lista = rotas.filter(R => vale(R.code)).sort((a, b) => porRota(a.code, b.code));
  const comLetra = fams.length > 1 && !expFam;                              // em "Todas", um título por letra
  const titulo = (code, ant) => comLetra && (!ant || familia(ant) !== familia(code)) ? `<h4 class="fh">${esc(familia(code))}</h4>` : '';
  const filtro = expRota || expFam;
  const pc = (n, t) => (t ? n / t * 100 : 0).toFixed(2) + '%';
  const lugares = R => [...new Set(R.arm.map(whereOf))].join(' · ');
  let h = `<div class="shd"><span class="plate">Expedição</span><span class="sum">${todasCam.length} a caminho · ${andam.length} ${andam.length === 1 ? 'rota' : 'rotas'} em andamento · dia ${fmtDia(S.dia)}</span><button type="button" class="xb" aria-label="Fechar">×</button></div>`;
  if (fams.length > 1) h += botoes('Filtrar', 'fam', fams, expFam, 'Todas');
  if (daFam.length > 1) h += botoes('Rota', 'rota', daFam, expRota, 'Todas ' + esc(famRota));
  h += `<h3 class="grp">A caminho da vaga${filtro ? ' · ' + esc(filtro) : ''} · ${cam.length}</h3>`;
  h += cam.length ? cam.map((c, i) => `${titulo(rotaDe(c), i && rotaDe(cam[i - 1]))}<div class="xa" style="--d:${Math.min(i, 20) * 30}ms"><span class="xrr">${esc(lbl(c))}</span><span class="d">${c.side ? 'de ' + esc(whereOf(c)) : 'sem stage'}${c.g ? ' · ' + esc(c.g) : ''}</span><time>${ha(c.ts)}</time><span class="who">${esc(c.nsa || '')}</span><button type="button" data-chegou="${c.id}" data-code="${esc(c.r[0])}">Chegou</button></div>`).join('')
    : `<p class="empty">${filtro ? `Nenhuma gaiola ${esc(filtro)} a caminho agora.` : 'Nenhuma gaiola a caminho agora. Quando o expedidor bipar a saída, ela aparece aqui.'}</p>`;
  h += `<div class="tabs" role="group" aria-label="Rotas">${[['and', 'Em andamento'], ['todas', 'Todas as rotas']].map(([k, t]) => `<button type="button" data-xtab="${k}" aria-pressed="${expTab === k}">${t}</button>`).join('')}</div>`;
  h += `<div class="xleg"><span style="--c:var(--ok)">chegou na vaga</span><span style="--c:var(--haz)">a caminho</span><span style="--c:#9EA6BB">no stage</span></div><div style="height:10px"></div>`;
  h += lista.length ? lista.map((R, i) => {
    const t = R.exp + R.cam.length + R.N;
    const falta = [R.cam.length ? `${R.cam.length} a caminho` : '', R.N ? `${R.N} no stage: ${lugares(R)}` : ''].filter(Boolean).join(' · ') || 'completa no sistema';
    return `${titulo(R.code, i && lista[i - 1].code)}<button type="button" class="xr" data-code="${esc(R.code)}" style="--d:${Math.min(i, 20) * 18}ms"><span class="xc">${esc(R.code)}</span><span class="xw">${R.rua ? 'Rua ' + R.rua : 'XPT'} · ${SIDE[R.side] || ''}</span><span class="xn"><b>${R.exp}</b>de ${t}</span><span class="xbar"><i class="k" style="width:${pc(R.exp, t)}"></i><i class="c" style="width:${pc(R.cam.length, t)}"></i><i class="s" style="width:${pc(R.N, t)}"></i></span><span class="xf${R.N || R.cam.length ? '' : ' ok'}">${esc(falta)}</span></button>`;
  }).join('') : `<p class="empty">${filtro ? `Nenhuma rota ${esc(filtro)} aqui.` : expTab === 'and' ? 'Nenhuma rota em andamento ainda.' : 'Nenhuma rota no sistema hoje.'}</p>`;
  $('#expB').innerHTML = h;
}
$('#exped').addEventListener('click', e => {
  if (e.target === $('#exped') || e.target.closest('.xb')) { $('#exped').hidden = true; return; }
  const tb = e.target.closest('[data-xtab]'); if (tb) { expTab = tb.dataset.xtab; drawExped(); return; }
  const fm = e.target.closest('[data-fam]'); if (fm) { expFam = fm.dataset.fam; expRota = ''; drawExped(); focar(`[data-fam="${expFam}"]`); return; }
  const ro = e.target.closest('[data-rota]'); if (ro) { expRota = ro.dataset.rota; drawExped(); focar(`[data-rota="${expRota}"]`); return; }
  const ch = e.target.closest('[data-chegou]'); if (ch) { if (e.detail > 1) return;      // duplo clique: o segundo cairia na gaiola de baixo
    ch.disabled = true; chegadaAoVivo(+ch.dataset.chegou, ch.dataset.code); return; }
  const r = e.target.closest('.xr[data-code]'); if (r) { $('#exped').hidden = true; selId = 0; go({v: 'route', code: r.dataset.code}); }
});
$('#bExp').onclick = abrirExped;
const focar = sel => { const b = $('#expB ' + sel); if (b) b.focus(); };    // o botão tocado continua com o foco depois de redesenhar
// Expedição e Ver tudo abertos acompanham os bips e as ações, sem repetir as animações de entrada.
function redesenharFolhas() {
  if (!$('#exped').hidden) { $('#expB').classList.add('quieto'); drawExped(); }
  if (!$('#tudo').hidden) { $('#tudoB').classList.add('quieto'); drawTudo(); }
}
setInterval(redesenharFolhas, 30000);        // "há N min" anda sozinho
