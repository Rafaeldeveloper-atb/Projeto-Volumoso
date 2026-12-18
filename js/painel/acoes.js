// Painel · o que o painel grava na planilha: stagear numa rua (o motor do script decide fileira, ilhota ou sombra),
// saída para a vaga, chegada e desfazer. E o aviso das áreas que ainda não têm stage zones (XPT, Big, Tintas e pneus).
'use strict';

// ---------- stagear pelo painel: quem decide fileira, ilhota ou sombra é o motor de regras ----------
let stz = null, stageEnviando = false;
function openStage(z, warn = '', val = '') {
  stz = z; $('#toast').classList.remove('on');
  const where = `Rua ${z.rua} · ${SIDE[z.side]}`;
  $('#stgB').innerHTML = `<div class="hd"><span class="plate">Stagear</span><span>${where}</span><button type="button" class="xb" data-close aria-label="Fechar">×</button></div>
    <label><input id="s2q" value="${esc(val)}" placeholder="Rota — ex.: VS14 · mista: VX6 VX7" autocomplete="off" spellcheck="false" aria-label="Rota da gaiola"></label>
    ${warn ? `<p class="warn">${warn}</p>` : ''}
    <div class="row2"><button type="button" class="cta y" data-go>${warn ? 'Stagear aqui mesmo assim' : 'Stagear'}</button></div>
    <p class="note">O sistema decide fileira, ilhota ou sombra. Rota que já está na rua vira excedente na sombra.</p>`;
  $('#stg').hidden = false; setTimeout(() => { const i = $('#s2q'); if (i && !warn) i.focus(); }, 60);
}
function closeStage() { $('#stg').hidden = true; stz = null; }
function parseCodes(v) { return [...new Set(v.toUpperCase().split(/[\s,;·]+/).filter(Boolean))]; }
$('#stg').addEventListener('click', e => {
  if (e.target === $('#stg') || e.target.closest('[data-close]')) { closeStage(); return; }
  if (e.target.closest('[data-go]')) doStageUI(!!$('#stgB .warn'));
});
$('#stg').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 's2q') { e.preventDefault(); doStageUI(!!$('#stgB .warn')); } });
function doStageUI(confirmed) {
  const codes = parseCodes($('#s2q').value), z = stz;
  if (!codes.length || codes.length > 4 || codes.some(c => !/^[A-Z]{1,4}\d{1,3}$/.test(c))) { toast('Use de 1 a 4 rotas, ex.: VS14 ou VX6 VX7', '', null, true); return; }
  stageAoVivo(codes, z, confirmed);
}
async function stageAoVivo(codes, z, confirmar) {
  if (stageEnviando) return;                                     // Enter duas vezes não grava duas gaiolas
  const zona = qrDaRua(z.side, z.rua); if (!zona) { toast('Stage zone da rua não encontrado.', '', null, true); return; }
  stageEnviando = true;
  const r = await api('stage', {raw: codes.join(' '), zona, confirmar: !!confirmar, comEstado: true});
  stageEnviando = false;
  if (!r) { avisarFalha(); return; }
  if (r.status === 'confirmar') { openStage(z, esc(r.msg), codes.join(' ')); return; }
  if (r.status !== 'ok') { toast(r.msg, '', null, true); return; }
  closeStage(); aplicarEstado(r.estado);
  const c = r.cage, ev = (r.estado.ev || []).find(e => e.seq === r.evento), prev = ev && ev.prev;
  const same = st.v === 'rua' && st.side === c.side && st.r === c.rua;
  if (!same) go({v: 'rua', side: c.side, r: c.rua}); else render();
  setTimeout(() => {
    if (prev) flyArc(slotOf(prev), slotOf(c));
    setTimeout(() => { syncSprites('anim'); ring(slotOf(c)); setTimeout(() => peekCage(c), 600); }, prev ? 650 : 0);
    toast(r.detalhe ? `${r.msg} · ${r.detalhe}` : r.msg, 'Desfazer', () => desfazerAoVivo(r.evento));
  }, same ? 120 : (RM ? 0 : 1000));
}

// ---------- saída para a vaga, chegada e desfazer: um toque no painel ----------
async function saidaAoVivo(cs, code) {
  let r = null;
  for (const c of cs) { r = await api('saida', {raw: code, id: c.id, comEstado: true}); if (!r || r.status !== 'ok') break; }
  if (!r) { avisarFalha(); return; }
  if (r.estado) aplicarEstado(r.estado);
  if (r.status !== 'ok') { render(); syncSprites('anim'); toast(r.msg, '', null, true); return; }
  const c0 = cs[0], R = routes().get(code);
  if (!R || !R.N) st = {v: 'rua', side: c0.side, r: c0.rua};
  render(); syncHash(); requestAnimationFrame(() => requestAnimationFrame(camera));
  syncSprites('anim'); for (const c of cs) ring(slotOf(c));
  if (cs.length > 1) toast(`${code}: ${cs.length} gaiolas a caminho da vaga`, 'Expedição', () => abrirExped());
  else toast(`${r.msg} · ${r.detalhe}`, 'Desfazer', () => desfazerAoVivo(r.evento));
}
async function chegadaAoVivo(id, code) {
  const r = await api('chegada', {raw: code, id, comEstado: true});
  if (!r) { avisarFalha(); return; }
  if (r.estado) aplicarEstado(r.estado);
  render(); syncSprites('anim'); if (!$('#exped').hidden) drawExped();
  if (r.status !== 'ok') { toast(r.msg, '', null, true); return; }
  toast(`${r.msg} · ${r.detalhe}`, 'Desfazer', () => desfazerAoVivo(r.evento));
}
async function desfazerAoVivo(ev) {
  const r = await api('desfazer', {evento: ev, comEstado: true});
  if (!r) { avisarFalha(); return; }
  if (r.estado) aplicarEstado(r.estado);
  render(); syncSprites('anim'); if (!$('#exped').hidden) drawExped();
  toast(r.status === 'ok' ? 'Desfeito' : r.msg, '', null, r.status !== 'ok');
}

// ================= área em construção (XPT, Big, Tintas e pneus) =================
function openCons(k) {
  $('#consT').textContent = k === 'big' ? 'Área Big' : k === 'xpt' ? 'XPT' : 'Tintas e pneus';
  $('#consP').textContent = k === 'xpt' ? 'O XPT ainda não tem stage zones cadastrados. Ele entra numa próxima etapa do projeto.' : 'Esta área ainda não tem stage zones. O mapeamento dela entra numa próxima etapa do projeto.';
  $('#cons').hidden = false; setTimeout(() => $('#cons [data-close]').focus(), 50);
}
$('#cons').addEventListener('click', e => { if (e.target === $('#cons') || e.target.closest('[data-close]')) $('#cons').hidden = true; });
