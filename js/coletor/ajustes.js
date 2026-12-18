// Coletor · ajustes, detalhes de um bip, desfazer e a partida da tela.
'use strict';
function abrirCfg() {
  const ultimo = HIST[0];
  $('#cfg .sh').innerHTML = `<h2 id="cfgT">Ajustes <button type="button" class="x" data-close aria-label="Fechar">×</button></h2>
    <label>Nome deste aparelho<input type="text" id="cfgNome" value="${esc(NOME)}" autocomplete="off"></label>
    <div class="sw">Som ao bipar <input type="checkbox" id="cfgSom" ${PREF.som ? 'checked' : ''}></div>
    <div class="sw">Vibrar ao bipar <input type="checkbox" id="cfgVib" ${PREF.vib ? 'checked' : ''}></div>
    <small>Aparelho detectado: ${IS_COLETOR ? 'coletor (leitor de QR)' : 'celular'}</small>
    ${ultimo && ultimo.raw ? `<label>Conteúdo bruto do último QR de gaiola<pre>${esc(ultimo.raw)}</pre></label>` : ''}
    <small>Dia ${esc(EST && EST.dia ? EST.dia.split('-').reverse().join('/') : '—')} · versão ${esc((EST && EST.versao) || '—')}</small>`;
  $('#cfg').hidden = false;
}
function fecharCfg() { const n = $('#cfgNome'); if (n && n.value.trim()) { NOME = n.value.trim().slice(0, 30); ls.set('vol-nome', NOME); } PREF.som = $('#cfgSom') ? $('#cfgSom').checked : PREF.som; PREF.vib = $('#cfgVib') ? $('#cfgVib').checked : PREF.vib; ls.set('vol-pref', PREF); $('#cfg').hidden = true; $('#foot').textContent = NOME; focusWedge(); }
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
    if (r.status === 'ok') { const h = HIST.find(x => x.evento === ev); if (h) { h.st = 'w'; h.msg = 'desfeito'; ls.set('vol-hist', HIST); drawHist(); } lastOk = null; } }
  catch (e) { toast(e && (e.tipo === 'chave' || e.tipo === 'config') ? e.message : 'Sem conexão: não deu para desfazer'); }
}
$('#cfg').addEventListener('click', e => { const u = e.target.closest('[data-undo]'); if (u) { fecharCfg(); return desfazer(+u.dataset.undo); } if (e.target === $('#cfg') || e.target.closest('[data-close]')) fecharCfg(); });
$('#net').onclick = () => {
  if (FILA.length) { filaEnviar(); toast('Tentando enviar a fila…'); }
  else if (!$('#aviso').hidden) toast($('#avisoT').textContent);
  else toast(online ? 'Conectado à planilha do volumoso' : 'Sem conexão. Confira a internet do aparelho.');
};
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#cfg').hidden) fecharCfg(); else if (!$('#dig').hidden) fecharDig(); else if (!$('#rota').hidden) fecharRota(); else if (M.view !== 'scan' || M.step > 1) reset(); } });

// ---------- partida ----------
$('#foot').textContent = NOME;
for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-pressed', b.dataset.mode === M.mode);
setNet(null); drawHist(); render(); drawLista();
atualizar(true).then(() => { if (online === null) setNet(false); });
agendar();
if (FILA.length) setTimeout(filaEnviar, 800);
