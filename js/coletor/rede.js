// Coletor · rede: conversa com a planilha só por js/api.js; o selo da conexão, a lista do dia, o novo dia e a presença.
'use strict';
let online = null, parado = false, ultimaFalha = null;   // parado: desconectado (aqui ou pelo painel)
function setNet(s) {
  online = s; const n = $('#net'), q = guardados(), m = FILA.length;
  n.className = 'net ' + (q ? 'fila' : s ? 'ok' : s === null ? '' : 'off');
  $('#netT').textContent = q ? `${q} na fila` : s === null ? 'conectando…' : !s ? 'sem conexão' : m > 1 ? `salvando ${m}` : 'conectado';
}
/** Problema que não se resolve sozinho (chave, endereço do script, script fora do ar): fica à vista até a próxima resposta boa. */
function mostrarAviso(e) {
  const fixo = !!e && e.tipo !== 'rede' && e.tipo !== 'tempo';
  $('#aviso').hidden = !fixo;
  if (fixo) $('#avisoT').textContent = e.message;
}
async function api(acao, body) {
  // o painel mostra cada aparelho conectado: o nome, se é coletor (leitor de QR) ou celular, e o modo em que está
  const dados = Object.assign({dev: DEV, nome: NOME, nt: NT, origem: 'coletor', tipo: IS_COLETOR || MODO === 'leitor' ? 'coletor' : 'celular', modo: M.mode,
    vis: document.hidden ? 0 : 1, fila: guardados()}, body || {}), uid = dados.uid;
  delete dados.uid;
  try {
    const r = acao === 'estado' ? await API.consultar(acao, dados) : await API.gravar(acao, dados, uid);
    ultimaFalha = null; setNet(true); mostrarAviso(null);
    if (r && (r.agora || acao === 'estado')) acertarHora(r.agora || Date.now());
    if (r && r.eu) nomeDoPainel(r.eu);
    return r;
  } catch (e) {
    ultimaFalha = e; setNet(false); mostrarAviso(e);
    if (e.tipo === 'limite' && !FILA.length) $('#netT').textContent = 'esperando vaga';   // 10 aparelhos já conectados
    if (e.tipo === 'desligado') desconectado('painel');                                 // o gestor desconectou este aparelho
    throw e;
  }
}

// ---------- a lista do dia: as gaiolas de todos os aparelhos, para as listas e para o resultado do bip aparecer na hora ----------
// Saída e Chegada consultam a cada 3 s (resposta mínima quando nada mudou); no Stage, a cada 5 s.
// Com a tela apagada ou outro app na frente, para de consultar e volta sozinho.
let EST = null, DRIFT = 0, HORA = 0, pollT = 0, pollP = null, pingT = Date.now();       // pollP: a consulta em andamento
/** A hora que vale é a da planilha (o relógio do aparelho pode estar errado). O que foi bipado antes da primeira resposta é acertado aqui. */
function acertarHora(agora) {
  DRIFT = agora - Date.now();
  if (HORA) return;
  HORA = 1;
  for (const x of FILA) if (!x.hora) { x.t0 += DRIFT; x.hora = 1; }
  guardarFila();
}
function atualizar() {
  if (parado) return Promise.resolve();
  if (!pollP) pollP = api('estado', {desde: EST ? EST.seq : null}).then(r => {
    if (!r.igual && Array.isArray(r.cages)) novoEstado(r);
    filaEnviar();                                              // a rede respondeu: o que ficou guardado vai agora
  }).catch(() => {}).then(() => { pollP = null; });
  return pollP;
}
function agendar() {
  clearTimeout(pollT);
  if (document.hidden || parado) return;
  const ms = M.mode === 'stage' ? 5000 : 3000;
  pollT = setTimeout(async () => { if (M.mode !== 'stage' || Date.now() - pingT > 4500) { pingT = Date.now(); await atualizar(); } agendar(); }, ms);
}
function novoEstado(e) {
  if (EST && e.seq < EST.seq && (e.ini || 0) < (EST.ini || 0)) return;       // resposta de antes do novo dia, que chegou atrasada
  // saiu da planilha antes do último bip daqui ser gravado: chegou velha, a próxima consulta traz a certa
  if (EST && e.seq < MEU.seq && e.dia === EST.dia && (e.ini || 0) === (EST.ini || 0) && Date.now() - MEU.t < 10000) return;
  const jaTinha = !!EST;
  EST = e; conferirDia(e, jaTinha); drawLista(); drawFaltam(); acompanhar();
}

// ---------- novo dia no painel: o coletor recomeça do zero (na hora, ou quando voltar a se conectar) ----------
// Sai tudo o que é de antes do dia começar: a tela e as janelas que estavam abertas, as últimas bipagens, a última saída, o último
// corredor usado, o lado escolhido na lista e os bips guardados sem rede (não entram no dia novo).
let DIA = ls.get('vol-dia', 0);                          // a hora em que o dia de agora começou (vem da planilha)
function conferirDia(e, jaTinha) {                       // jaTinha: já havia uma lista do dia na tela (conta no primeiro novo dia da planilha)
  const nd = (e.ev || []).filter(x => x.tipo === 'novo-dia').pop();      // script antigo, sem "ini": o aviso de novo dia nos eventos
  const ini = e.ini || (nd ? nd.t : 0);
  if (!ini || ini === DIA) return;
  const virou = DIA > 0 || jaTinha, tinha = HIST.length + (SAIDA ? 1 : 0), f0 = FILA.length;
  DIA = ini; ls.set('vol-dia', DIA);
  HIST = HIST.filter(h => h.t + DRIFT >= ini);
  FILA = FILA.filter(x => !(x.t0 < ini));
  if (SAIDA && !(SAIDA.t >= ini)) SAIDA = null;
  const fora = f0 - FILA.length;
  if (!virou && !fora && tinha === HIST.length + (SAIDA ? 1 : 0)) return;   // aparelho novo: não tem nada de antes
  ls.set('vol-hist', HIST); ls.set('vol-saida', SAIDA); guardarFila();
  cool.clear(); placa = lido = {raw: '', t: 0}; ULT = null; RECUSAS = [];
  PREF.lado = 'B'; ls.set('vol-pref', PREF);
  if (!$('#cfg').hidden) fecharCfg();
  $('#dig').hidden = true;
  if (!$('#tarde').hidden) avisarTarde();                // fecha (ou fica só com a pergunta de um bip que já é do dia novo)
  if (!(M.g && M.g.t + DRIFT >= ini)) reset();
  drawHist(); setNet(online);
  toast('Novo dia: o coletor recomeçou.' + (fora ? ` ${fora} ${fora === 1 ? 'bip guardado de antes ficou' : 'bips guardados de antes ficaram'} fora.` : ''));
}

// ---------- presença: o painel sabe se o aparelho está na tela, fora da tela ou se fechou ----------
// Saiu da tela (outra página, outro aplicativo, tela apagada): "fora". Fechou a página: "sair" (some da lista do painel).
// O aviso sai sem esperar resposta, porque a página pode estar fechando.
function presenca(ev) { API.avisar('presenca', {dev: DEV, origem: 'coletor', ev}); }
document.addEventListener('visibilitychange', () => { if (document.hidden && !parado) presenca('fora'); });
let saindo = false;                                      // a página está fechando (ou recarregando)
addEventListener('pagehide', e => { saindo = true; if (!parado) presenca(e.persisted ? 'fora' : 'sair'); });
addEventListener('pageshow', () => { saindo = false; });
/** O painel renomeou este aparelho: o nome novo vale aqui também (vale o nome mais recente). */
function nomeDoPainel(eu) {
  if (!eu.n || eu.n === NOME || !(eu.nt > NT)) return;
  NOME = eu.n; NT = eu.nt; ls.set('vol-nome', NOME); ls.set('vol-nome-t', NT);
  $('#foot').textContent = NOME;
  const i = $('#cfgNome'); if (i && document.activeElement !== i) i.value = NOME;
}
