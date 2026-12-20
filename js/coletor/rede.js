// Coletor · rede: conversa com a planilha só por js/api.js; fila quando a rede cai; estado para as listas.
'use strict';
let FILA = ls.get('vol-fila', []), online = null, enviandoFila = false, parado = false;   // parado: desconectado (aqui ou pelo painel)
function setNet(s) {
  online = s; const n = $('#net'), q = FILA.length;
  n.className = 'net ' + (q ? 'fila' : s ? 'ok' : s === null ? '' : 'off');
  $('#netT').textContent = q ? `${q} na fila` : s ? 'conectado' : s === null ? 'conectando…' : 'sem conexão';
}
/** Problema que não se resolve sozinho (chave, endereço do script, script fora do ar): fica à vista até a próxima resposta boa. */
function mostrarAviso(e) {
  const fixo = !!e && e.tipo !== 'rede' && e.tipo !== 'tempo';
  $('#aviso').hidden = !fixo;
  if (fixo) $('#avisoT').textContent = e.message;
}
const LEITURAS = {estado: 1, rota: 1, gaiola: 1};
async function api(acao, body, tries = 1) {
  // o painel mostra cada aparelho conectado: o nome, se é coletor (leitor de QR) ou celular, e o modo em que está
  const dados = Object.assign({dev: DEV, nome: NOME, nt: NT, origem: 'coletor', tipo: IS_COLETOR || MODO === 'leitor' ? 'coletor' : 'celular', modo: M.mode,
    vis: document.hidden ? 0 : 1, fila: FILA.length}, body || {}), uid = dados.uid;
  delete dados.uid;
  try {
    const r = LEITURAS[acao] ? await API.consultar(acao, dados) : await API.gravar(acao, dados, uid);
    setNet(true); mostrarAviso(null);
    if (r && r.agora) DRIFT = r.agora - Date.now();
    if (r && r.eu) nomeDoPainel(r.eu);
    return r;
  } catch (e) {
    setNet(false); mostrarAviso(e);
    if (e.tipo === 'limite' && !FILA.length) $('#netT').textContent = 'esperando vaga';   // 10 aparelhos já conectados
    if (e.tipo === 'desligado') desconectado('painel');                                 // o gestor desconectou este aparelho
    if (tries > 1 && e.tipo !== 'chave' && e.tipo !== 'config' && e.tipo !== 'limite' && e.tipo !== 'desligado') { await new Promise(r => setTimeout(r, 900)); return api(acao, body, tries - 1); }
    throw e;
  }
}
/** Envia a fila, um bip por vez e nunca duas vezes ao mesmo tempo. O reenvio leva o mesmo uid: a planilha não duplica. */
async function filaEnviar() {
  if (enviandoFila || !FILA.length || parado) return;
  enviandoFila = true;
  const item = FILA[0];
  try {
    let r = await api(item.acao, item.body);
    // bip guardado antes do QR da gaiola (saída pela placa, rota em dois lugares): sai a primeira gaiola da fila da rota
    if (r && r.status === 'escolher' && r.opcoes && r.opcoes.length) r = await api(item.acao, Object.assign({}, item.body, {id: r.opcoes[0].id}));
    // stage guardado que a planilha quer confirmar (letra em outra rua, sombra com vaga): a gaiola já está lá, fica registrada
    if (r && r.status === 'confirmar' && item.acao === 'stage' && !item.body.confirmar) r = await api(item.acao, Object.assign({}, item.body, {confirmar: true}));
    FILA = FILA.filter(x => x !== item); ls.set('vol-fila', FILA);
    histMark(item.hid, r); if (r.status !== 'ok') toast(`Da fila: ${r.msg}`); setNet(true);
    enviandoFila = false; filaEnviar();
  } catch (_) { enviandoFila = false; setNet(false); }
}
setInterval(() => { if (FILA.length) filaEnviar(); }, 5000);
addEventListener('online', filaEnviar);

// ---------- estado da operação (para as listas de saída e chegada) ----------
// Saída e Chegada consultam a cada 3 s (resposta mínima quando nada mudou); no Stage, um sinal de vida a cada 5 s.
// Com a tela apagada ou outro app na frente, para de consultar e volta sozinho.
let EST = null, DRIFT = 0, pollT = 0, pollBusy = false, pingT = Date.now();
async function atualizar(forcar) {
  if (pollBusy || parado) return; pollBusy = true;
  try {
    const r = await api('estado', {desde: forcar || !EST ? null : EST.seq});
    if (r && !r.igual && Array.isArray(r.cages)) novoEstado(r);
    else if (r && r.igual && EST) EST.devs = r.devs;
  } catch (_) {} finally { pollBusy = false; }
}
function agendar() {
  clearTimeout(pollT);
  if (document.hidden || parado) return;
  const ms = M.mode === 'stage' ? 5000 : 3000;               // no Stage, um sinal de vida a cada 5 s: online no painel, novo dia e nome ao vivo
  pollT = setTimeout(async () => { if (M.mode !== 'stage' || Date.now() - pingT > 4500) { pingT = Date.now(); await atualizar(); } agendar(); }, ms);
}
function aplicarEstado(e) { if (e && Array.isArray(e.cages)) novoEstado(e); }
// Corredor e vagas abertos: as rotas de cada vaga acompanham os outros aparelhos, redesenhando só o que mudou.
// A tela do "chegou?" não muda com a consulta: um botão trocando debaixo do dedo gravaria sem querer.
function novoEstado(e) {
  EST = e; conferirDia(e); drawLista(); drawFaltam();
  const v = M.view === 'corredor' ? viewCorredor : M.view === 'vaga' ? viewVaga : null;
  if (v) { const h = v(); if (h !== M.telaChegada) $('#body').innerHTML = M.telaChegada = h; }
}

// ---------- novo dia no painel: o coletor recomeça também (na hora, ou quando voltar a se conectar) ----------
// Sai o que é de antes do dia começar: as últimas bipagens, a última saída e os bips guardados sem rede (não entram no dia novo).
function conferirDia(e) {
  const nd = (e.ev || []).filter(x => x.tipo === 'novo-dia').pop();      // script antigo, sem "ini": o aviso de novo dia nos eventos
  const ini = e.ini || (nd ? nd.t : 0);
  if (!ini) return;
  const h0 = HIST.length, f0 = FILA.length, s0 = !!SAIDA;
  HIST = HIST.filter(h => h.t + DRIFT >= ini);
  FILA = FILA.filter(x => !(x.body && x.body.t0 < ini));
  if (SAIDA && !(SAIDA.t >= ini)) SAIDA = null;
  const fora = f0 - FILA.length;
  if (HIST.length === h0 && !fora && s0 === !!SAIDA) return;
  ls.set('vol-hist', HIST); ls.set('vol-fila', FILA); ls.set('vol-saida', SAIDA);
  drawHist(); setNet(online);
  toast('Novo dia: o coletor recomeçou.' + (fora ? ` ${fora} ${fora === 1 ? 'bip guardado de antes ficou' : 'bips guardados de antes ficaram'} fora.` : ''));
}

// ---------- presença: o painel sabe se o aparelho está na tela, fora da tela ou se fechou ----------
// Saiu da tela (outra página, outro aplicativo, tela apagada): "fora". Fechou a página: "sair" (some da lista do painel).
// O aviso sai sem esperar resposta, porque a página pode estar fechando.
function presenca(ev) { API.avisar('presenca', {dev: DEV, origem: 'coletor', ev}); }
document.addEventListener('visibilitychange', () => { if (document.hidden && !parado) presenca('fora'); });
addEventListener('pagehide', e => { if (!parado) presenca(e.persisted ? 'fora' : 'sair'); });
/** O painel renomeou este aparelho: o nome novo vale aqui também (vale o nome mais recente). */
function nomeDoPainel(eu) {
  if (!eu.n || eu.n === NOME || !(eu.nt > NT)) return;
  NOME = eu.n; NT = eu.nt; ls.set('vol-nome', NOME); ls.set('vol-nome-t', NT);
  $('#foot').textContent = NOME;
  const i = $('#cfgNome'); if (i && document.activeElement !== i) i.value = NOME;
}
