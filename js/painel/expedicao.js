// Painel · Expedição: as gaiolas a caminho da vaga (o botão Chegou pergunta a vaga) e como está cada rota.
// "Ordenar por": rota (A → Z), saída mais recente, saída mais antiga, ou uma letra (VC, VF…) que vem primeiro.
// As letras aparecem sozinhas no menu conforme as gaiolas saem do stage, sempre em ordem.
'use strict';
let expTab = 'and', expOrd = 'rota', menuOrd = false;
const familia = code => code.replace(/\d+$/, '');
const porRota = (a, b) => byCode(familia(a), familia(b)) || byCode(a, b);
const ORDENS = {rota: 'Rota (A → Z)', recente: 'Saída mais recente', antiga: 'Saída mais antiga'};
const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
function atualizarExpN() {
  const n = S ? S.cages.filter(c => c.st === 'cam').length + SEM.filter(c => c.st === 'cam').length : 0, b = $('#expN');
  b.hidden = !n; b.textContent = n;
}
function abrirExped() { $('#exped').hidden = false; menuOrd = false; $('#expB').classList.remove('quieto'); drawExped(); setTimeout(() => { const x = $('#exped .xb'); if (x) x.focus(); }, 30); }
/** [primeiro, depois]: com uma letra escolhida, as dela vêm primeiro; o resto segue na mesma ordem. */
function ordenar(lista, codigo, hora, L) {
  const cmp = expOrd === 'recente' ? (a, b) => hora(b) - hora(a) || porRota(codigo(a), codigo(b))
    : expOrd === 'antiga' ? (a, b) => (hora(a) || Infinity) - (hora(b) || Infinity) || porRota(codigo(a), codigo(b))
    : (a, b) => porRota(codigo(a), codigo(b)) || hora(a) - hora(b);
  if (!L) return [lista.slice().sort(cmp), []];
  const dela = x => familia(codigo(x)) === L;
  return [lista.filter(dela).sort(cmp), lista.filter(x => !dela(x)).sort(cmp)];
}
function drawExped() {
  const all = [...routes().values()];
  const todasCam = S.cages.filter(c => c.st === 'cam').concat(SEM.filter(c => c.st === 'cam'));
  const fams = [...new Set(todasCam.flatMap(c => c.r.map(familia)))].sort(byCode);
  if (!todasCam.length) menuOrd = false;
  if (expOrd.startsWith('L:') && !fams.includes(expOrd.slice(2))) expOrd = 'rota';         // a letra escolhida já chegou toda
  const L = expOrd.startsWith('L:') ? expOrd.slice(2) : '';
  const codigo = c => (L && c.r.find(x => familia(x) === L)) || c.r[0];                  // gaiola mista: a rota da letra escolhida
  const [camA, camB] = ordenar(todasCam, codigo, c => c.ts || 0, L);
  const andam = all.filter(R => R.cam.length || (R.exp && R.N));                         // a rota que chegou inteira já foi: fica só em "Todas as rotas"
  const rotas = expTab === 'and' ? andam : all.filter(R => R.N || R.cam.length || R.exp);
  const saiu = R => Math.max(0, ...todasGaiolas().filter(c => c.ts && c.r.includes(R.code)).map(c => c.ts));
  const [rA, rB] = ordenar(rotas, R => R.code, saiu, L);
  const porLetra = expOrd === 'rota' && !L && fams.length > 1;                            // em ordem de rota, um título por letra
  const titulo = (code, ant) => porLetra && (!ant || familia(ant) !== familia(code)) ? `<h4 class="fh">${esc(familia(code))}</h4>` : '';
  const qtd = f => todasCam.filter(c => c.r.some(x => familia(x) === f)).length;
  const opc = (k, t, extra = '') => `<button type="button" role="menuitemradio" aria-checked="${expOrd === k}" data-ord="${esc(k)}"><span>${t}</span>${extra}</button>`;
  const menu = `<div class="ordem"><button type="button" class="ob" data-menu aria-haspopup="true" aria-expanded="${menuOrd}">Ordenar por: <b>${esc(L || ORDENS[expOrd])}</b>${SETA}</button>${menuOrd
    ? `<div class="om" role="menu">${Object.keys(ORDENS).map(k => opc(k, ORDENS[k])).join('')}${fams.length ? `<p>Letra da rota primeiro</p>${fams.map(f => opc('L:' + f, esc(f), `<small>${qtd(f)} a caminho</small>`)).join('')}` : ''}</div>` : ''}</div>`;
  const pc = (n, t) => (t ? n / t * 100 : 0).toFixed(2) + '%';
  const lugares = R => [...new Set(R.arm.map(whereOf))].join(' · ');
  const linha = (c, i, lista, k) => `${titulo(codigo(c), i && codigo(lista[i - 1]))}<div class="xa${L && familia(codigo(c)) === L ? ' hl' : ''}" style="--d:${Math.min(k, 12) * 20}ms"><span class="xrr">${esc(lbl(c))}</span><span class="d">${c.side ? 'de ' + esc(whereOf(c)) : 'sem stage'}${c.g ? ' · ' + esc(c.g) : ''}</span><time>${ha(c.ts)}</time><span class="who">${esc(c.nsa || '')}</span><button type="button" data-chegou="${c.id}">Chegou</button></div>`;
  const cartao = (R, i, lista, k) => {
    const t = R.exp + R.cam.length + R.N;
    const falta = [R.cam.length ? `${R.cam.length} a caminho` : '', R.N ? `${R.N} no stage: ${lugares(R)}` : '', R.vagas.length ? naVaga(R) : ''].filter(Boolean).join(' · ') || 'completa no sistema';
    return `${titulo(R.code, i && lista[i - 1].code)}<button type="button" class="xr${L && familia(R.code) === L ? ' hl' : ''}" data-code="${esc(R.code)}" style="--d:${Math.min(k, 12) * 14}ms"><span class="xc">${esc(R.code)}</span><span class="xw">${R.rua ? 'Rua ' + R.rua : 'XPT'} · ${SIDE[R.side] || ''}</span><span class="xn"><b>${R.exp}</b>de ${t}</span><span class="xbar"><i class="k" style="width:${pc(R.exp, t)}"></i><i class="c" style="width:${pc(R.cam.length, t)}"></i><i class="s" style="width:${pc(R.N, t)}"></i></span><span class="xf${R.N || R.cam.length ? '' : ' ok'}">${esc(falta)}</span></button>`;
  };
  // i: a posição dentro da própria lista (para o título da letra); k: a posição na tela (para o tempo da entrada)
  const grupo = (A, B, f) => A.map((x, i) => f(x, i, A, i)).join('') + (L && B.length ? `<h4 class="fh">Outras rotas · ${B.length}</h4>${B.map((x, i) => f(x, i, B, i + A.length)).join('')}` : '');
  let h = `<div class="shd"><span class="plate">Expedição</span><span class="sum">${todasCam.length} a caminho · ${andam.length} ${andam.length === 1 ? 'rota' : 'rotas'} em andamento · dia ${fmtDia(S.dia)}</span><button type="button" class="csv" data-vagas>${VAGAS_IC}<span>Vagas</span></button><button type="button" class="csv" data-planilha>${BAIXAR}<span>Baixar planilha</span></button><button type="button" class="xb" aria-label="Fechar">×</button></div>`;
  h += `<div class="xtop"><h3 class="grp">A caminho da vaga · ${todasCam.length}</h3>${todasCam.length ? menu : ''}</div>`;
  if (L) h += `<h4 class="fh hl">${esc(L)} · ${camA.length}</h4>`;
  h += todasCam.length ? grupo(camA, camB, linha) : '<p class="empty">Nenhuma gaiola a caminho agora. Quando o expedidor bipar a saída, ela aparece aqui.</p>';
  h += `<div class="tabs" role="group" aria-label="Rotas">${[['and', 'Em andamento'], ['todas', 'Todas as rotas']].map(([k, t]) => `<button type="button" data-xtab="${k}" aria-pressed="${expTab === k}">${t}</button>`).join('')}</div>`;
  h += `<div class="xleg"><span style="--c:var(--ok)">chegou na vaga</span><span style="--c:var(--haz)">a caminho</span><span style="--c:#9EA6BB">no stage</span></div><div style="height:10px"></div>`;
  if (L && rA.length) h += `<h4 class="fh hl">${esc(L)} · ${rA.length}</h4>`;
  h += rotas.length ? grupo(rA, rB, cartao) : `<p class="empty">${expTab === 'and' ? 'Nenhuma rota em andamento ainda.' : 'Nenhuma rota no sistema hoje.'}</p>`;
  $('#expB').innerHTML = h;
}
const focar = (raiz, sel) => { const b = $(`${raiz} ${sel}`); if (b) b.focus(); };   // o botão tocado continua com o foco depois de redesenhar
$('#exped').addEventListener('click', e => {
  if (e.detail > 1) return;
  if (e.target === $('#exped') || e.target.closest('.xb')) { $('#exped').hidden = true; return; }
  if (e.target.closest('[data-menu]')) { menuOrd = !menuOrd; drawExped(); focar('#expB', menuOrd ? '[data-ord][aria-checked="true"]' : '[data-menu]'); return; }
  const o = e.target.closest('[data-ord]'); if (o) { expOrd = o.dataset.ord; menuOrd = false; drawExped(); focar('#expB', '[data-menu]'); return; }
  if (menuOrd && !e.target.closest('.om')) { menuOrd = false; drawExped(); }               // tocou fora: o menu fecha
  if (e.target.closest('[data-planilha]')) { baixarPlanilha(); return; }
  if (e.target.closest('[data-vagas]')) { abrirVagas(); return; }
  const tb = e.target.closest('[data-xtab]'); if (tb) { expTab = tb.dataset.xtab; drawExped(); focar('#expB', `[data-xtab="${expTab}"]`); return; }
  const ch = e.target.closest('[data-chegou]'); if (ch) { if (e.detail > 1) return;      // duplo clique: não abre duas vezes
    const c = camPorId(+ch.dataset.chegou); if (c) abrirChegada(c); return; }
  const r = e.target.closest('.xr[data-code]'); if (r) { $('#exped').hidden = true; selId = 0; go({v: 'route', code: r.dataset.code}); }
});
$('#exped').addEventListener('keydown', e => { if (e.key === 'Escape' && menuOrd) { e.stopPropagation(); menuOrd = false; drawExped(); focar('#expB', '[data-menu]'); } });
$('#bExp').onclick = abrirExped;
// Expedição, Vagas, Ver tudo e a escolha da vaga, quando abertos, acompanham os bips e as ações sem repetir as animações de entrada.
function redesenharFolhas() {
  const f = document.activeElement, raiz = f && f.closest && f.closest('#expB, #vagB'), k = raiz && ['data-ord', 'data-menu', 'data-xtab', 'data-chegou', 'data-code', 'data-corr', 'data-vagas', 'data-planilha'].find(a => f.hasAttribute(a));
  const sel = k && `#${raiz.id} [${k}${f.getAttribute(k) ? `="${f.getAttribute(k)}"` : ''}]`;
  if (!$('#exped').hidden) { $('#expB').classList.add('quieto'); drawExped(); }
  if (!$('#vagas').hidden) { $('#vagB').classList.add('quieto'); drawVagas(); }
  if (!$('#tudo').hidden) { $('#tudoB').classList.add('quieto'); drawTudo(); }
  if (!$('#cheg').hidden) redesenharChegada();
  else if (sel) { const b = $(sel); if (b) b.focus(); }
}
setInterval(redesenharFolhas, 30000);        // "há N min" anda sozinho
