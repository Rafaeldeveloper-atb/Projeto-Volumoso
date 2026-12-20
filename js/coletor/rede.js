// Coletor · rede: conversa com a planilha só por js/api.js; fila quando a rede cai; estado para as listas.
'use strict';
let FILA = ls.get('vol-fila', []), online = null, enviandoFila = false;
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
  const dados = Object.assign({dev: DEV, nome: NOME, origem: 'coletor', tipo: IS_COLETOR || MODO === 'leitor' ? 'coletor' : 'celular', modo: M.mode}, body || {}), uid = dados.uid;
  delete dados.uid;
  try {
    const r = LEITURAS[acao] ? await API.consultar(acao, dados) : await API.gravar(acao, dados, uid);
    setNet(true); mostrarAviso(null);
    if (r && r.agora) DRIFT = r.agora - Date.now();
    return r;
  } catch (e) {
    setNet(false); mostrarAviso(e);
    if (e.tipo === 'limite' && !FILA.length) $('#netT').textContent = 'esperando vaga';   // 10 aparelhos já conectados
    if (tries > 1 && e.tipo !== 'chave' && e.tipo !== 'config' && e.tipo !== 'limite') { await new Promise(r => setTimeout(r, 900)); return api(acao, body, tries - 1); }
    throw e;
  }
}
/** Envia a fila, um bip por vez e nunca duas vezes ao mesmo tempo. O reenvio leva o mesmo uid: a planilha não duplica. */
async function filaEnviar() {
  if (enviandoFila || !FILA.length) return;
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
// Saída e Chegada consultam a cada 3 s (resposta mínima quando nada mudou); no Stage, só um sinal de vida a cada 45 s.
// Com a tela apagada ou outro app na frente, para de consultar e volta sozinho.
let EST = null, DRIFT = 0, pollT = 0, pollBusy = false, pingT = Date.now();
async function atualizar(forcar) {
  if (pollBusy) return; pollBusy = true;
  try {
    const r = await api('estado', {desde: forcar || !EST ? null : EST.seq});
    if (r && !r.igual && Array.isArray(r.cages)) novoEstado(r);
    else if (r && r.igual && EST) EST.devs = r.devs;
  } catch (_) {} finally { pollBusy = false; }
}
function agendar() {
  clearTimeout(pollT);
  if (document.hidden) return;
  const ms = M.mode === 'stage' ? 45000 : 3000;
  pollT = setTimeout(async () => { if (M.mode !== 'stage' || Date.now() - pingT > 40000) { pingT = Date.now(); await atualizar(); } agendar(); }, ms);
}
function aplicarEstado(e) { if (e && Array.isArray(e.cages)) novoEstado(e); }
// Corredor e vagas abertos: as rotas de cada vaga acompanham os outros aparelhos, redesenhando só o que mudou.
// A tela do "chegou?" não muda com a consulta: um botão trocando debaixo do dedo gravaria sem querer.
function novoEstado(e) {
  EST = e; drawLista();
  const v = M.view === 'corredor' ? viewCorredor : M.view === 'vaga' ? viewVaga : null;
  if (v) { const h = v(); if (h !== M.telaChegada) $('#body').innerHTML = M.telaChegada = h; }
}
