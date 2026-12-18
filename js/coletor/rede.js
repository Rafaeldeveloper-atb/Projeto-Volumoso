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
  const dados = Object.assign({dev: DEV, nome: NOME, origem: 'coletor'}, body || {}), uid = dados.uid;
  delete dados.uid;
  try {
    const r = LEITURAS[acao] ? await API.consultar(acao, dados) : await API.gravar(acao, dados, uid);
    setNet(true); mostrarAviso(null);
    if (r && r.agora) DRIFT = r.agora - Date.now();
    return r;
  } catch (e) {
    setNet(false); mostrarAviso(e);
    if (tries > 1 && e.tipo !== 'chave' && e.tipo !== 'config') { await new Promise(r => setTimeout(r, 900)); return api(acao, body, tries - 1); }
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
    if (r && r.status === 'escolher' && r.opcoes && r.opcoes.length) r = await api(item.acao, Object.assign({}, item.body, {id: r.opcoes[0].id}));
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
    if (r && !r.igual && Array.isArray(r.cages)) guardarEstado(r);
    else if (r && r.igual && EST) EST.devs = r.devs;
  } catch (_) {} finally { pollBusy = false; }
}
function agendar() {
  clearTimeout(pollT);
  if (document.hidden) return;
  const ms = M.mode === 'stage' ? 45000 : 3000;
  pollT = setTimeout(async () => { if (M.mode !== 'stage' || Date.now() - pingT > 40000) { pingT = Date.now(); await atualizar(); } agendar(); }, ms);
}
function aplicarEstado(e) { if (e && Array.isArray(e.cages)) guardarEstado(e); }
/** Estado novo. Se o QR obrigatório da gaiola mudou (o painel liga e desliga), a tela de bipar se redesenha. */
function guardarEstado(e) { const antes = !!(EST && EST.qr); EST = e; drawLista(); if (!!e.qr !== antes && M.view === 'scan' && !M.busy) render(); }
