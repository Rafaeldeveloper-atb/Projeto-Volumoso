// Painel · Expedição: as gaiolas a caminho da vaga (o botão Chegou pergunta a vaga) e como está cada rota.
// "Ordenar por": rota (A → Z), saída mais recente ou mais antiga, vaga de destino, falta menos para completar, ou uma letra
// (VC, VF…): aí só as gaiolas e as rotas dela aparecem, e o resto some até tocar em "Mostrar todas". As letras aparecem
// sozinhas no menu conforme as gaiolas saem do stage, sempre em ordem.
// Rota em andamento pisca em amarelo enquanto faltam gaiolas para chegar na vaga (mais devagar quando falta pouco).
'use strict';
let expTab = 'and', expOrd = 'rota', expVolta = 'rota', menuOrd = false;      // expVolta: a ordem de antes de escolher a letra ("Mostrar todas" volta para ela)
const porRota = (a, b) => byCode(familia(a), familia(b)) || byCode(a, b);
const ORDENS = {rota: 'Rota (A → Z)', recente: 'Saída mais recente', antiga: 'Saída mais antiga', vaga: 'Vaga de destino (1 → 64)', falta: 'Falta menos para completar'};
const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
function atualizarExpN() {
  const n = S ? S.cages.filter(c => c.st === 'cam').length + SEM.filter(c => c.st === 'cam').length : 0, b = $('#expN');
  b.hidden = !n; b.textContent = n;
}
function abrirExped() { $('#exped').hidden = false; menuOrd = false; $('#expB').classList.remove('quieto'); drawExped(); setTimeout(() => { const x = $('#exped .xb'); if (x) x.focus(); }, 30); }
const dif = (x, y) => x === y ? 0 : x - y;                    // sem NaN quando os dois são "sem valor" (Infinity)
/** A lista na ordem escolhida. chave(x) → {code, hora, vaga, falta}; com uma letra escolhida, em ordem de rota. */
function ordenar(lista, chave) {
  const K = new Map(lista.map(x => [x, chave(x)])), k = x => K.get(x);
  const pelo = {recente: (a, b) => dif(k(b).hora, k(a).hora), antiga: (a, b) => dif(k(a).hora || Infinity, k(b).hora || Infinity),
    vaga: (a, b) => dif(k(a).vaga, k(b).vaga), falta: (a, b) => dif(k(a).falta, k(b).falta)}[expOrd];
  return lista.slice().sort((a, b) => (pelo ? pelo(a, b) : 0) || porRota(k(a).code, k(b).code) || dif(k(a).hora, k(b).hora));
}
function drawExped() {
  const RMp = routes(), all = [...RMp.values()], aCaminho = todasGaiolas().filter(c => c.st === 'cam');
  const emAndamento = R => R.cam.length || (R.exp && R.N);                               // a rota que chegou inteira já foi: fica só em "Todas as rotas"
  if (expOrd.startsWith('L:') && !all.some(R => familia(R.code) === expOrd.slice(2)) && !aCaminho.some(c => c.r.some(x => familia(x) === expOrd.slice(2)))) expOrd = expVolta;   // a letra escolhida saiu do sistema (desfeita)
  // com uma letra escolhida, só as gaiolas e as rotas dela aparecem
  const L = expOrd.startsWith('L:') ? expOrd.slice(2) : '', dela = code => !L || familia(code) === L, todasCam = aCaminho.filter(c => c.r.some(dela));
  const fams = [...new Set(aCaminho.flatMap(c => c.r).concat(all.filter(emAndamento).map(R => R.code)).map(familia).concat(L || []))].sort(byCode);
  const codigo = c => (L && c.r.find(x => familia(x) === L)) || c.r[0];                  // gaiola mista: a rota da letra escolhida
  const vagaDe = code => { const R = RMp.get(code); return R && R.vagas.length ? Math.min(...R.vagas) : Infinity; };   // onde a rota já chegou hoje
  const faltaDe = code => { const R = RMp.get(code); return R && progressoDe(R).faltam || Infinity; };                // rota completa vai para o fim
  const saiu = R => Math.max(0, ...todasGaiolas().filter(c => c.ts && c.r.includes(R.code)).map(c => c.ts));
  const chaveC = c => ({code: codigo(c), hora: c.ts || 0, vaga: vagaDe(codigo(c)), falta: faltaDe(codigo(c))});
  const chaveR = R => ({code: R.code, hora: saiu(R), vaga: vagaDe(R.code), falta: faltaDe(R.code)});
  const minhas = all.filter(R => dela(R.code)), andam = minhas.filter(emAndamento);
  const cam = ordenar(todasCam, chaveC), rotas = ordenar(expTab === 'and' ? andam : minhas, chaveR);
  // títulos dos grupos: a letra (em ordem de rota), a vaga de destino ou quanto falta
  const cab = expOrd === 'vaga' ? code => { const v = vagaDe(code); return v === Infinity ? 'Vaga ainda não definida' : `Vaga ${v}`; }
    : expOrd === 'falta' ? code => { const f = faltaDe(code); return f === Infinity ? 'Completas' : f === 1 ? 'Falta 1 gaiola' : `Faltam ${f} gaiolas`; }
    : expOrd === 'rota' && fams.length > 1 ? familia : null;
  const titulo = (code, ant) => cab && (!ant || cab(ant) !== cab(code)) ? `<h4 class="fh">${esc(cab(code))}</h4>` : '';
  const qtd = f => { const n = aCaminho.filter(c => c.r.some(x => familia(x) === f)).length; return n ? `${n} a caminho` : 'nenhuma a caminho'; };
  const opc = (k, t, extra = '') => `<button type="button" role="menuitemradio" aria-checked="${expOrd === k}" data-ord="${esc(k)}"><span>${t}</span>${extra}</button>`;
  const menu = `<div class="ordem">${L ? `<button type="button" class="ob so" data-ord="${expVolta}">Mostrar todas</button>` : ''}<button type="button" class="ob" data-menu aria-haspopup="true" aria-expanded="${menuOrd}">${L ? 'Só a letra' : 'Ordenar por:'} <b>${esc(L || ORDENS[expOrd])}</b>${SETA}</button>${menuOrd
    ? `<div class="om" role="menu">${Object.keys(ORDENS).map(k => opc(k, ORDENS[k])).join('')}${fams.length ? `<p>Mostrar só a letra</p>${fams.map(f => opc('L:' + f, esc(f), `<small>${qtd(f)}</small>`)).join('')}` : ''}</div>` : ''}</div>`;
  const pc = (n, t) => (t ? n / t * 100 : 0).toFixed(2) + '%';
  const lugares = R => [...new Set(R.arm.map(whereOf))].join(' · ');
  const vagas = R => R.vagas.slice().sort((a, b) => a - b), destino = R => R.vagas.length ? `${R.vagas.length > 1 ? 'vagas' : 'vaga'} ${vagas(R).join(', ')}` : '';
  const linha = (c, i, lista) => { const R = RMp.get(codigo(c)), d = R && destino(R);
    return `${titulo(codigo(c), i && codigo(lista[i - 1]))}<div class="xa" style="--d:${Math.min(i, 12) * 20}ms"><span class="xrr">${esc(lbl(c))}</span><span class="d">${c.side ? esc(daOnde(c)) : 'sem stage'}${c.g ? ' · ' + esc(c.g) : ''}${d ? ` <span class="dv">→ ${d}</span>` : ''}</span><time>${ha(c.ts)}</time><span class="who">${esc(c.nsa || '')}</span><button type="button" data-chegou="${c.id}">Chegou</button></div>`; };
  // barra da rota: um pedaço por gaiola (verde chegou, amarelo a caminho, cinza no stage); rota muito grande, barra contínua
  const barra = (R, t) => t <= 40 ? `<span class="xbar segs">${'<i class="k"></i>'.repeat(R.exp)}${'<i class="c"></i>'.repeat(R.cam.length)}${'<i class="s"></i>'.repeat(R.N)}</span>`
    : `<span class="xbar"><i class="k" style="width:${pc(R.exp, t)}"></i><i class="c" style="width:${pc(R.cam.length, t)}"></i><i class="s" style="width:${pc(R.N, t)}"></i></span>`;
  const cartao = (R, i, lista) => {
    const p = progressoDe(R), comecou = R.exp || R.cam.length, pi = comecou ? piscar(p.faltam) : {c: '', s: ''}, feita = !p.faltam && R.exp;
    const partes = [R.cam.length ? `${R.cam.length} a caminho` : '', R.N ? `${R.N} no stage (${lugares(R)})` : ''].filter(Boolean).join(' · ');
    const texto = feita ? gaiolasProntas(R.code, p.total, R.vagas)
      : comecou ? `${p.faltam === 1 ? 'Falta 1 gaiola' : `Faltam ${p.faltam} gaiolas`}: ${partes}` : partes;
    return `${titulo(R.code, i && lista[i - 1].code)}<button type="button" class="xr${feita ? ' feita' : ''}" data-code="${esc(R.code)}" style="--d:${Math.min(i, 12) * 14}ms"><span class="xc${pi.c}${feita ? ' ok' : ''}" style="${pi.s}">${feita ? CHECK : ''}${esc(R.code)}</span><span class="xw">${R.rua ? 'Rua ' + R.rua : 'XPT'} · ${SIDE[R.side] || ''}${R.vagas.length ? ` · <b>→ ${destino(R)}</b>` : ''}</span><span class="xn"><b>${R.exp}</b>de ${p.total}</span>${barra(R, p.total)}<span class="xf${feita ? ' ok' : comecou && p.faltam ? ' falta' : ''}">${esc(texto)}</span></button>`;
  };
  let h = `<div class="shd"><span class="plate">Expedição</span><span class="sum">${todasCam.length} a caminho · ${andam.length} ${andam.length === 1 ? 'rota' : 'rotas'} em andamento · dia ${fmtDia(S.dia)}</span><button type="button" class="csv nm" data-mapa>${NO_MAPA}<span>Ver no mapa</span></button><button type="button" class="csv" data-vagas>${VAGAS_IC}<span>Vagas</span></button><button type="button" class="csv" data-planilha>${BAIXAR}<span>Baixar planilha</span></button><button type="button" class="xb" aria-label="Fechar">×</button></div>`;
  h += `<div class="xtop"><h3 class="grp">${L ? esc(L) + ' a' : 'A'} caminho da vaga · ${cam.length}</h3>${fams.length ? menu : ''}</div>`;
  h += cam.map(linha).join('') || `<p class="empty">Nenhuma gaiola ${L ? esc(L) + ' ' : ''}a caminho agora. Quando o expedidor bipar a saída, ela aparece aqui.</p>`;
  h += `<div class="tabs" role="group" aria-label="Rotas">${[['and', 'Em andamento'], ['todas', 'Todas as rotas']].map(([k, t]) => `<button type="button" data-xtab="${k}" aria-pressed="${expTab === k}">${t}</button>`).join('')}</div>`;
  h += `<div class="xleg"><span style="--c:var(--ok)">chegou na vaga</span><span style="--c:var(--haz)">a caminho</span><span style="--c:#9EA6BB">no stage</span></div><div style="height:10px"></div>`;
  h += rotas.map(cartao).join('') || `<p class="empty">${expTab === 'and' ? `Nenhuma rota ${L ? esc(L) + ' ' : ''}em andamento ${L ? 'agora' : 'ainda'}.` : 'Nenhuma rota no sistema hoje.'}</p>`;
  const om = $('#expB .om'), rolado = om ? om.scrollTop : 0;
  $('#expB').innerHTML = h;
  if (rolado && menuOrd) $('#expB .om').scrollTop = rolado;                              // o menu aberto fica onde a pessoa rolou
}
const focar = (raiz, sel) => { const b = $(`${raiz} ${sel}`); if (b) b.focus(); };   // o botão tocado continua com o foco depois de redesenhar
$('#exped').addEventListener('click', e => {
  if (e.detail > 1) return;
  if (e.target === $('#exped') || e.target.closest('.xb')) { $('#exped').hidden = true; return; }
  if (e.target.closest('[data-menu]')) { menuOrd = !menuOrd; drawExped(); focar('#expB', menuOrd ? '[data-ord][aria-checked="true"]' : '[data-menu]'); return; }
  const o = e.target.closest('[data-ord]'); if (o) { expOrd = o.dataset.ord; if (!expOrd.startsWith('L:')) expVolta = expOrd; menuOrd = false; drawExped(); focar('#expB', '[data-menu]'); return; }
  if (menuOrd && !e.target.closest('.om')) { menuOrd = false; drawExped(); }               // tocou fora: o menu fecha
  if (e.target.closest('[data-planilha]')) { baixarPlanilha(); return; }
  if (e.target.closest('[data-vagas]')) { abrirVagas(); return; }
  if (e.target.closest('[data-mapa]')) { verNoMapa('exped'); return; }
  const tb = e.target.closest('[data-xtab]'); if (tb) { expTab = tb.dataset.xtab; drawExped(); focar('#expB', `[data-xtab="${expTab}"]`); return; }
  const ch = e.target.closest('[data-chegou]'); if (ch) { if (e.detail > 1) return;      // duplo clique: não abre duas vezes
    const c = camPorId(+ch.dataset.chegou); if (c) abrirChegada(c); return; }
  const r = e.target.closest('.xr[data-code]'); if (r) { $('#exped').hidden = true; selId = 0; go({v: 'route', code: r.dataset.code}); }
});
$('#exped').addEventListener('keydown', e => { if (e.key === 'Escape' && menuOrd) { e.stopPropagation(); menuOrd = false; drawExped(); focar('#expB', '[data-menu]'); } });
$('#bExp').onclick = abrirExped;
// Expedição, Vagas, Ver tudo e a escolha da vaga, quando abertos, acompanham os bips e as ações sem repetir as animações de entrada.
function redesenharFolhas() {
  const f = document.activeElement, raiz = f && f.closest && f.closest('#expB, #vagB, #tudoB'), k = raiz && ['data-mapa', 'data-ord', 'data-menu', 'data-xtab', 'data-chegou', 'data-code', 'data-corr', 'data-ver', 'data-vagas', 'data-planilha'].find(a => f.hasAttribute(a));
  const sel = k && `#${raiz.id} [${k}${f.getAttribute(k) ? `="${f.getAttribute(k)}"` : ''}]`;
  if (!$('#exped').hidden) { $('#expB').classList.add('quieto'); drawExped(); }
  if (!$('#vagas').hidden) { $('#vagB').classList.add('quieto'); drawVagas(); }
  if (!$('#tudo').hidden) { $('#tudoB').classList.add('quieto'); drawTudo(); }
  if (!$('#cheg').hidden) redesenharChegada();
  else if (sel) { const b = $(sel); if (b) b.focus({preventScroll: true}); }                // e a lista também não sai do lugar
}
setInterval(redesenharFolhas, 30000);        // "há N min" anda sozinho
