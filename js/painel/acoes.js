// Painel · o que o painel grava na planilha: stagear numa rua (o motor do script decide fileira, ilhota ou sombra),
// saída para a vaga, chegada e desfazer, sem esperar a resposta. E o aviso das áreas sem stage zones (XPT, Big, Tintas e pneus).
'use strict';

// ---------- stagear pelo painel: quem decide fileira, ilhota ou sombra é o motor de regras ----------
let stz = null, stageEnviando = false;
function openStage(z) {
  stz = z; $('#toast').classList.remove('on');
  const where = `Rua ${z.rua} · ${SIDE[z.side]}`;
  $('#stgB').innerHTML = `<div class="hd"><span class="plate">Stagear</span><span>${where}</span><button type="button" class="xb" data-close aria-label="Fechar">×</button></div>
    <label><input id="s2q" placeholder="Rota — ex.: VS14 · mista: VX6 VX7" autocomplete="off" spellcheck="false" aria-label="Rota da gaiola"></label>
    <div class="row2"><button type="button" class="cta y" data-go>Stagear</button></div>
    <p class="note">O sistema decide fileira, ilhota ou sombra. Rota que já está na rua vira excedente na sombra.</p>`;
  $('#stg').hidden = false; setTimeout(() => { const f = $('#s2q'); if (f) f.focus(); }, 60);
}
function closeStage() { $('#stg').hidden = true; stz = null; }
function parseCodes(v) { return [...new Set(v.toUpperCase().split(/[\s,;·]+/).filter(Boolean))]; }
$('#stg').addEventListener('click', e => {
  if (e.target === $('#stg') || e.target.closest('[data-close]')) { closeStage(); return; }
  if (e.target.closest('[data-go]')) doStageUI();
});
$('#stg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 's2q') { e.preventDefault(); doStageUI(); } });
function doStageUI() {
  const codes = parseCodes($('#s2q').value), z = stz;
  if (!codes.length || codes.length > 4 || codes.some(c => !/^[A-Z]{1,4}\d{1,4}$/.test(c))) { toast('Use de 1 a 4 rotas, ex.: VS14 ou VX6 VX7', '', null, true); return; }
  stageAoVivo(codes, z, false);
}

// ---------- alerta: o stage precisa de confirmação (rota ou letra em outra rua, sombra com a rua ainda com vaga) ----------
const ALERTA = {'outra-rua': 'Essa rota já está em outra rua', 'letra-outra-rua': 'Essa letra está em outra rua', 'sombra-com-vaga': 'A rua ainda tem vaga'};
let alertaSim = null, alertaDesde = 0;
function abrirAlerta(r, sim) {
  alertaSim = sim; alertaDesde = Date.now();
  $('#alB').innerHTML = `<svg class="tri" viewBox="0 0 64 56" aria-hidden="true"><path d="M32 4 60 52H4z" fill="#FF7A00" stroke="#17191E" stroke-width="3.5" stroke-linejoin="round"/><path d="M32 20v14" stroke="#17191E" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="43" r="3.8" fill="#17191E"/></svg>
    <h2 id="alT">${esc(ALERTA[r.motivo] || 'Atenção')}</h2><p id="alM">${esc(r.msg)}</p>
    <div class="row2"><button type="button" class="cta y" data-nao>Não, cancelar</button><button type="button" class="cta lj" data-sim>Stagear mesmo assim</button></div>`;
  $('#alerta').hidden = false; setTimeout(() => { const b = $('#alB [data-nao]'); if (b) b.focus(); }, 60);   // o "não" vem marcado
}
function fecharAlerta() { $('#alerta').hidden = true; alertaSim = null; }
$('#alerta').addEventListener('click', e => {
  if (e.detail > 1 || Date.now() - alertaDesde < 400) return;             // o clique que já vinha não decide o alerta
  if (e.target.closest('[data-sim]')) { const f = alertaSim; fecharAlerta(); if (f) f(); return; }
  if (e.target === $('#alerta') || e.target.closest('[data-nao]')) fecharAlerta();
});
// ---------- gravar sem esperar: o painel mostra na hora e o script confirma por trás ----------
// As gravações vão uma de cada vez, na ordem. Enquanto alguma está no caminho, a consulta de 2 s espera, e o que o painel
// já mostrou ("previsões") é refeito em cima de cada resposta do script, para o mapa não piscar.
// t0: o dia da tela em que a pessoa tocou. Se outro computador já começou um novo dia, o script não aceita: não mexe no dia novo.
let gravando = 0, filaGravar = Promise.resolve();
const previsoes = new Set(), nascendo = new Map();                    // nascendo: número provisório → a gravação do stage dela, enquanto o script não diz o número de verdade
function gravar(pedidos, prever) {
  const dia = S ? S.ini : 0;
  gravando++;
  if (prever) { previsoes.add(prever); prever(); }
  const feito = filaGravar.then(async () => {
    let r = null;
    for (const [acao, dados] of pedidos) { r = await api(acao, Object.assign({comEstado: true, t0: dia || ''}, dados)); if (!r || r.status !== 'ok') break; }
    return r;
  });
  filaGravar = feito;
  return feito.then(async r => {
    await soltar();
    gravando--; if (prever) previsoes.delete(prever);
    if (r && r.estado) (mudouDia(r.estado) ? recomecarDia : aplicarEstado)(r.estado); else S.seq = -1;   // sem resposta: a próxima consulta traz o dia inteiro de novo
    for (const f of previsoes) f();
    if (!gravando) agendar(0);
    return r;
  });
}
/** O script não aceitou: diz por quê. */
function recusado(r) { toast(r.motivo === 'outro-dia' ? 'Novo dia: mapa limpo. O que você tocou era do dia que acabou e ficou fora.' : r.msg, '', null, true); }
/** Aviso de uma gravação: sai na hora com o que o painel já sabe e troca pelo texto do script quando ele responde. */
function aviso(msg) {
  const a = {msg, evento: 0, pend: null};
  a.desfazer = () => { if (a.evento) desfazerAoVivo(a.evento); else if (a.pend) a.pend.then(r => { if (r && r.status === 'ok') desfazerAoVivo(r.evento); }); };
  a.mostrar = () => { a.visto = true; toast(a.msg, 'Desfazer', a.desfazer); };
  a.atualizar = (texto, ev) => {
    const aberto = a.visto && $('#toast').classList.contains('on') && $('#tmsg').textContent === a.msg;
    a.msg = texto; a.evento = ev; if (aberto) a.mostrar();
  };
  return a;
}

// O motor do script decide fileira, ilhota ou sombra. Para não esperar a resposta, o painel prevê com a mesma regra
// (js/previsao.js) e já mostra a gaiola; a resposta do script confirma ou corrige o lugar.
async function stageAoVivo(codes, z, confirmar) {
  if (stageEnviando) return;                                     // Enter duas vezes não grava duas gaiolas
  const zona = qrDaRua(z.side, z.rua); if (!zona) { toast('Stage zone da rua não encontrado.', '', null, true); return; }
  const raw = codes.join(' '), p = preverStage(S.cages, codes, {tipo: 'rua', lado: z.side, rua: z.rua}, confirmar);
  let temp = null, av = null;
  if (p) {                                                       // mostra na hora; a janela fecha já
    temp = {id: -Date.now(), r: codes, side: z.side, rua: z.rua, area: p.area, pos: p.pos, st: 'arm', t: Date.now() + DRIFT, ts: 0, tc: 0,
            seq: S.seq + 1, conf: 'prov', ns: 'Painel', nsa: '', nc: '', g: '', vg: 0};
    closeStage(); av = aviso(`${lbl(temp)} → ${whereOf(temp)}`);
  } else {                                                       // o script vai perguntar: espera com a janela aberta
    stageEnviando = true; const b = $('#stgB [data-go]'); if (b) { b.disabled = true; b.textContent = 'Conferindo…'; }
  }
  const pend = gravar([['stage', {raw, zona, confirmar: !!confirmar}]], temp && (() => S.cages.push(temp)));
  if (av) { nascendo.set(temp.id, pend); av.pend = pend; mostrarStage(temp, p.prev, av); }
  const r = await pend; if (temp) setTimeout(() => nascendo.delete(temp.id), 60000);
  stageEnviando = false;
  const bt = $('#stgB [data-go]'); if (bt && bt.disabled) { bt.disabled = false; bt.textContent = 'Stagear'; }
  if (temp && (!r || r.status !== 'ok')) S.cages = S.cages.filter(c => c !== temp);   // não gravou: a gaiola mostrada antes sai do mapa
  if (!r) { if (temp) { render(); syncSprites('anim'); } avisarFalha(); return; }
  if (r.status === 'confirmar') { render(); syncSprites('anim'); closeStage(); abrirAlerta(r, () => stageAoVivo(codes, z, true)); return; }
  if (r.status !== 'ok') { render(); syncSprites('anim'); recusado(r); return; }
  const texto = r.detalhe ? `${r.msg} · ${r.detalhe}` : r.msg;
  if (av) { render(); if (av.visto) syncSprites('anim'); av.atualizar(texto, r.evento); return; }
  closeStage();
  const ev = (r.estado.ev || []).find(e => e.seq === r.evento);
  av = aviso(texto); av.evento = r.evento;
  mostrarStage(r.cage, ev && ev.prev, av);
}
/** Leva o painel até a rua, faz a gaiola cair no lugar dela (voando da gaiola da mesma rota, se for excedente) e avisa. */
function mostrarStage(c, prev, av) {
  const same = st.v === 'rua' && st.side === c.side && st.r === c.rua;
  if (!same) go({v: 'rua', side: c.side, r: c.rua}); else render();
  MAPA4D.entrou(c, prev);                                       // no 4D quem espera a câmera chegar é o galpão
  const cair = () => {
    if (prev) flyArc(slotOf(prev), slotOf(c));
    setTimeout(() => { syncSprites('anim'); ring(slotOf(c)); setTimeout(() => peekCage(c), 600); }, prev ? 650 : 0);
    av.mostrar();
  };
  if (same || RM) setTimeout(cair, same ? 80 : 0); else aposCamera(cair, 900);   // cai quando a câmera termina de chegar
}

// ---------- saída para a vaga, chegada e desfazer: um toque no painel, e o mapa muda na hora ----------
async function saidaAoVivo(cs, code) {
  if (cs.some(c => c.id < 0)) {                                  // o script ainda não respondeu ao stage dela: a saída espera o número de verdade
    toast(`Gravando o stage de ${lbl(cs.find(c => c.id < 0))}. A saída vai em seguida.`); const rs = await Promise.all(cs.map(c => nascendo.get(c.id)));
    cs = cs.map((c, i) => (c.id < 0 ? S.cages.find(x => rs[i] && rs[i].cage && x.id === rs[i].cage.id) : S.cages.find(x => x.id === c.id))).filter(c => c && c.st === 'arm'); if (!cs.length) return;
  }
  const ids = cs.map(c => c.id), agora = Date.now() + DRIFT, c0 = cs[0];
  const prever = () => { for (const c of S.cages) if (ids.indexOf(c.id) >= 0) { c.st = 'cam'; c.ts = agora; c.nsa = 'Painel'; } atualizarExpN(); };
  const av = aviso(cs.length > 1 ? `${code}: ${cs.length} gaiolas a caminho da vaga` : `${lbl(c0)} a caminho da vaga · saiu ${daOnde(c0)}`);
  const pend = gravar(ids.map(id => ['saida', {raw: code, id}]), prever);
  av.pend = pend; MAPA4D.darSaida(ids);                          // no 4D ela já vai andando, e a câmera fica com ela até ela ir embora da rua
  const R = routes().get(code);
  if (!R || !R.N) { let v = st.volta; while (v && (v.code === code || v.abre)) v = v.volta; st = ondeVoltar(v) || (c0.rua ? {v: 'rua', side: c0.side, r: c0.rua} : {v: 'xpt', side: c0.side}); }      // saiu a última da rota: volta para onde ela foi aberta
  render(); irJunto();
  syncSprites('anim'); for (const c of cs) ring(slotOf(c));
  redesenharFolhas();
  if (cs.length > 1) toast(av.msg, 'Expedição', () => { fecharJanelas(); abrirExped(); }); else av.mostrar();
  const r = await pend;
  render(); syncSprites('anim'); redesenharFolhas();
  if (!r) { avisarFalha(); return; }
  if (r.status !== 'ok') { recusado(r); return; }
  if (cs.length === 1) av.atualizar(`${r.msg} · ${r.detalhe}`, r.evento);
}
// Chegada com a vaga escolhida na janela "Chegou". Pelo QR da gaiola quando ela tem um (vale também no script publicado
// antes da 3.4); sem QR, pela gaiola exata (id).
async function chegadaAoVivo(c0, vaga) {
  const id = c0.id, agora = Date.now() + DRIFT, achar = () => S.cages.find(x => x.id === id) || SEM.find(x => x.id === id);
  const prever = () => {
    const c = achar(); if (!c) return;
    c.st = 'ok'; c.tc = agora; c.vg = vaga;
    for (const k of c.r) S.expLog.push({code: k, side: c.side, rua: c.rua, area: c.area, t: agora, vg: vaga});
    atualizarExpN();
  };
  const av = aviso(`${lbl(c0)} chegou na vaga ${vaga}`);
  const pend = gravar([['chegada', c0.g ? {gaiola: c0.g, id, vaga} : {raw: c0.r[0], id, vaga}]], prever);
  av.pend = pend;
  render(); syncSprites('anim'); redesenharFolhas();
  av.mostrar();
  const r = await pend;
  render(); syncSprites('anim'); redesenharFolhas();
  if (!r) { avisarFalha(); return; }
  if (r.status !== 'ok') { recusado(r); return; }
  av.atualizar(`${r.msg} · ${r.detalhe}`, r.evento);
}
async function desfazerAoVivo(ev) {
  toast('Desfazendo…');
  const r = await gravar([['desfazer', {evento: ev}]]);
  render(); syncSprites('anim'); redesenharFolhas();
  if (!r) { avisarFalha(); return; }
  if (r.status === 'ok') toast('Desfeito'); else recusado(r);
}

// ================= área em construção (XPT, Big, Tintas e pneus) =================
function openCons(k) {
  $('#consT').textContent = k === 'big' ? 'Área Big' : k === 'xpt' ? 'XPT' : 'Tintas e pneus';
  $('#consP').textContent = k === 'xpt' ? 'O XPT ainda não tem stage zones cadastrados. Ele entra numa próxima etapa do projeto.' : 'Esta área ainda não tem stage zones. O mapeamento dela entra numa próxima etapa do projeto.';
  $('#cons').hidden = false; setTimeout(() => $('#cons [data-close]').focus(), 50);
}
$('#cons').addEventListener('click', e => { if (e.target === $('#cons') || e.target.closest('[data-close]')) $('#cons').hidden = true; });
