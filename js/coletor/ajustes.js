// Coletor · ajustes, detalhes de um bip, desfazer e a partida da tela.
'use strict';
function abrirCfg() {
  const ultimo = HIST[0];
  $('#cfg .sh').innerHTML = `<h2 id="cfgT">Ajustes <button type="button" class="x" data-close aria-label="Fechar">×</button></h2>
    <label>Nome deste aparelho<input type="text" id="cfgNome" value="${esc(NOME)}" autocomplete="off"></label>
    <div class="sw">Som ao bipar <input type="checkbox" id="cfgSom" ${PREF.som ? 'checked' : ''}></div>
    <div class="sw">Vibrar ao bipar <input type="checkbox" id="cfgVib" ${PREF.vib ? 'checked' : ''}></div>
    <small>ID deste aparelho: <b>${esc(DEV)}</b> · ${IS_COLETOR ? 'coletor (leitor de QR)' : 'celular'}</small>
    ${ultimo && ultimo.raw ? `<label>Conteúdo bruto do último QR de gaiola<pre>${esc(ultimo.raw)}</pre></label>` : ''}
    <small>Dia ${esc(EST && EST.dia ? EST.dia.split('-').reverse().join('/') : '—')} · versão ${esc((EST && EST.versao) || '—')}</small>
    <button type="button" class="big n desc" data-desc>Desconectar este aparelho</button>`;
  $('#cfg').hidden = false;
}
function fecharCfg() {
  const n = $('#cfgNome'), novo = n ? n.value.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  if (novo && novo !== NOME) {                                // o painel vê o nome novo na hora
    NOME = novo; NT = Date.now() + DRIFT; ls.set('vol-nome', NOME); ls.set('vol-nome-t', NT);
    atualizar(); pingT = Date.now();
  }
  PREF.som = $('#cfgSom') ? $('#cfgSom').checked : PREF.som; PREF.vib = $('#cfgVib') ? $('#cfgVib').checked : PREF.vib; ls.set('vol-pref', PREF);
  $('#cfg').hidden = true; $('#foot').textContent = NOME; focusWedge();
}
$('#bCfg').onclick = abrirCfg;
function abrirDetalhe(h) {
  if (!h) return;
  $('#cfg .sh').innerHTML = `<h2>${esc(h.rot)} <button type="button" class="x" data-close aria-label="Fechar">×</button></h2>
    <p class="dmsg">${esc(h.msg || '')}</p>
    <small>${new Date(h.t).toLocaleString('pt-BR')}</small>
    ${h.raw ? `<label>QR da gaiola (bruto)<pre>${esc(h.raw)}</pre></label>` : ''}${h.zona ? `<label>QR do stage zone (bruto)<pre>${esc(h.zona)}</pre></label>` : ''}
    ${h.evento && ['stage', 'saida', 'chegada'].includes(h.st) && Date.now() - h.t < 10 * 60e3 ? `<button type="button" class="big n" data-undo="${h.evento}">Desfazer</button>` : ''}`;
  $('#cfg').hidden = false;
}
async function desfazer(ev) {
  if (!ev) return;
  try { const r = await api('desfazer', {evento: ev, comEstado: M.mode !== 'stage'}); toast(r.msg); if (r.estado) aplicarEstado(r.estado);
    if (r.status === 'ok') { const h = HIST.find(x => x.evento === ev); if (h) { h.st = 'w'; h.msg = 'desfeito'; ls.set('vol-hist', HIST); drawHist(); } } }
  catch (e) { toast(e && (e.tipo === 'chave' || e.tipo === 'config') ? e.message : 'Sem conexão: não deu para desfazer'); }
}
$('#cfg').addEventListener('click', e => { const u = e.target.closest('[data-undo]'); if (u) { fecharCfg(); return desfazer(+u.dataset.undo); }
  if (e.target.closest('[data-desc]')) return perguntarDesconectar();
  if (e.target.closest('[data-desc-sim]')) return desconectado('aparelho');
  if (e.target === $('#cfg') || e.target.closest('[data-close]')) fecharCfg(); });
// ---------- desconectar: pelo botão daqui (com confirmação) ou pelo painel; a página fecha ----------
function perguntarDesconectar() {
  $('#cfg .sh').innerHTML = `<h2 id="cfgT">Desconectar? <button type="button" class="x" data-close aria-label="Fechar">×</button></h2>
    <p class="dmsg">Este aparelho sai do sistema e some da lista do painel. Para voltar, abra o link ou bipe o QR do painel de novo.</p>
    ${FILA.length ? `<p class="avs">${FILA.length} ${FILA.length === 1 ? 'bip ainda não foi' : 'bips ainda não foram'} para a planilha. ${FILA.length === 1 ? 'Ele fica guardado' : 'Eles ficam guardados'} neste aparelho e ${FILA.length === 1 ? 'entra' : 'entram'} quando ele voltar.</p>` : ''}
    <button type="button" class="big y" data-desc-sim>Sim, desconectar</button><button type="button" class="big n" data-close>Não</button>`;
}
function desconectado(quem) {
  if (parado) return;
  parado = true; clearTimeout(pollT); camStop();
  if (quem === 'aparelho') presenca('desconectar');
  $('#cfg').hidden = true; $('#rota').hidden = true; $('#dig').hidden = true;
  $('#fimT').textContent = quem === 'painel' ? 'Desconectado pelo painel' : 'Desconectado';
  $('#fimP').textContent = quem === 'painel' ? 'O gestor desconectou este aparelho no painel. Para voltar, toque em Conectar de novo.' : 'Este aparelho saiu do sistema. Pode fechar esta página.';
  $('#fim').hidden = false; $('#fimB').focus();
  // a página fecha quando o navegador deixa (aberta direto pelo link ou pela câmera); senão fica a tela de desconectado
  setTimeout(() => { if (history.length <= 1 || window.opener) window.close(); }, 600);
}
$('#fimB').onclick = () => location.reload();
$('#net').onclick = () => {
  if (FILA.length) { filaEnviar(); toast('Tentando enviar a fila…'); }
  else if (!$('#aviso').hidden) toast($('#avisoT').textContent);
  else toast(online ? 'Conectado à planilha do volumoso' : 'Sem conexão. Confira a internet do aparelho.');
};
addEventListener('keydown', e => { if (e.key === 'Escape' && !parado) { if (!$('#cfg').hidden) fecharCfg(); else if (!$('#dig').hidden) fecharDig(); else if (!$('#rota').hidden) fecharRota(); else if (!M.busy && (M.view !== 'scan' || M.step > 1)) reset(); } });

// ---------- partida ----------
$('#foot').textContent = NOME;
for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-pressed', b.dataset.mode === M.mode);
setNet(null); drawHist(); render(); drawLista();
atualizar(true).then(() => { if (online === null) setNet(false); });
agendar();
if (FILA.length) setTimeout(filaEnviar, 800);
