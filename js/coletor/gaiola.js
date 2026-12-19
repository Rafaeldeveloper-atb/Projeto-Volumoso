// Coletor · QR da gaiola: o que vem depois do primeiro bip (os 600 códigos do servidor/Codigo.gs).
//   Stage:   QR da gaiola → rota digitada → QR da rua ou da sombra.
//   Saída:   QR da gaiola → QR da expedição.
//   Chegada: QR da gaiola → "chegou?" → corredor → vaga → tela verde (a gaiola sai do painel e da expedição).
//            Rota que já chegou numa vaga hoje: "Sim, na vaga 34" direto. Vaga que parece engano pede confirmação.
// Qualquer outro QR no primeiro bip dá a tela vermelha e não grava nada.
'use strict';
// respostas do script que são de gaiola errada: vão para a tela vermelha
const MOTIVOS_QR = ['nao-gaiola', 'gaiola-ocupada', 'gaiola-livre', 'ja-saiu', 'coletor-antigo', 'expedicao'];

// ---------- tela vermelha: nada é gravado ----------
function telaVermelha(titulo, texto) {
  $('#rota').hidden = true;
  clearTimeout(autoT);
  M.res = {titulo, texto: texto || ''}; M.view = 'bloq'; M.busy = false; M.uid = null; M.g = null; M.step = 1;
  beep('bad'); render();
}
function viewBloq(r) {
  return `<div class="res vermelha" role="alert"><div class="ic">${ICON.x}</div><div class="rt">${esc(r.titulo)}</div>
    ${r.texto ? `<div class="det">${esc(r.texto)}</div>` : ''}<button type="button" class="big y" data-act="prox">OK</button></div>`;
}
/** O que veio no lugar do QR da gaiola: [o que é, o que fazer]. */
function qrErrado(raw) {
  if (pareceZona(raw)) return ['Você bipou um Stage Zone', 'Primeiro bipe o QR da gaiola.'];
  if (expedicaoDe(raw)) return ['Esse é o QR da expedição', 'Primeiro bipe o QR da gaiola.'];
  return ['Bipe o QR da gaiola', ''];
}

// ---------- o QR da gaiola foi bipado ----------
async function aoQRGaiola(gq, raw) {
  const G = {gaiola: {codigo: gq.codigo, raw, info: null}, raw: '', rs: null, rot: gq.codigo, info: null};
  M.g = G; M.sugVista = 0; ok();
  if (M.mode === 'stage') abrirRota();
  else if (M.mode === 'saida') { M.step = 2; render(); }
  else { M.view = 'chegou'; beep('tap'); render(); }
  let info;
  try { info = await api('gaiola', {raw}); } catch (_) { if (M.g === G && M.view !== 'bloq') render(); return; }   // sem conexão: a planilha confere quando o bip chegar
  const antes = M.view === 'scan' || M.view === 'chegou' || M.view === 'corredor' || M.view === 'vaga' || M.view === 'vagaconf';
  if (M.g !== G || !antes) return;                                         // já bipou outra coisa ou já enviou
  G.gaiola.info = info;
  if (info.cage && M.mode !== 'stage') { G.rs = info.cage.r; G.rot = info.rotulo; }
  if (M.mode === 'stage' && info.ocupada) return telaVermelha(info.ocupada);
  if (M.mode === 'saida' && (info.fora || info.cage.st !== 'arm')) return telaVermelha(info.fora || info.ocupada);
  if (M.mode === 'chegada' && info.fora) return telaVermelha(info.fora);
  render();
}

// ---------- stage: a rota da gaiola, digitada ----------
function abrirRota() {
  $('#rotaG').innerHTML = `<span class="tag">${esc(M.g.gaiola.codigo)}</span>`;
  const i = $('#rotaV'); i.value = ''; $('#rotaE').hidden = true;
  $('#rota').hidden = false; render();
  setTimeout(() => i.focus(), 60);
}
function fecharRota() { $('#rota').hidden = true; reset(); }
function confirmarRota() {
  const i = $('#rotaV'), v = i.value.trim(), gq = gaiolaDe(v);
  if (gq || /[{}"]/.test(v) || zonaDe(v) || expedicaoDe(v)) {            // o leitor bipou um QR dentro do campo da rota
    i.value = '';
    if (gq && gq.codigo === M.g.gaiola.codigo) return;                     // a mesma gaiola de novo (bip duplo): ignora
    $('#rotaE').textContent = gq ? 'Esse é o QR de outra gaiola. Digite a rota (ex.: VC4).' : pareceZona(v) ? 'Isso é um Stage Zone. Primeiro digite a rota (ex.: VC4).' : 'Digite a rota (ex.: VC4).';
    $('#rotaE').hidden = false; beep('bad'); return;
  }
  const rs = lerEtiqueta(v);
  if (pareceZona(v) || !rs.length || !rs.every(x => ROTA_RE.test(x))) { $('#rotaE').textContent = pareceZona(v) ? 'Isso é um Stage Zone. Digite a rota (ex.: VC4).' : 'Digite a rota (ex.: VC4).'; $('#rotaE').hidden = false; beep('bad'); return; }
  const G = M.g; G.raw = v; G.rs = rs; G.rot = rotulo(rs);
  $('#rota').hidden = true; M.step = 2; render();
  api('rota', {raw: v}).then(info => { if (M.g === G) { G.info = info; if (M.view === 'scan') render(); } }, () => { if (M.g === G && M.view === 'scan') render(); });
}
$('#rota').addEventListener('click', e => { if (e.target === $('#rota') || e.target.closest('[data-close]')) fecharRota(); });
$('#rotaOk').onclick = confirmarRota;
$('#rotaV').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); confirmarRota(); } });

// ---------- saída: depois do QR da gaiola, o QR da expedição ----------
function aoExpedicao(raw, src) {
  if (expedicaoDe(raw)) { ok(); return enviar('saida', {expedicao: raw}); }
  const gq = gaiolaDe(raw);
  if (gq && gq.codigo === M.g.gaiola.codigo) { if (src !== 'camera') erro('Essa gaiola já foi bipada. Agora bipe o QR da expedição.'); return; }
  if (src === 'camera') suprimir(raw, 8000, 2);
  if (gq) return erro('Esse é o QR de outra gaiola. Bipe o QR da expedição.', raw);
  erro(pareceZona(raw) ? 'Isso é um Stage Zone. Bipe o QR da expedição.' : 'Bipe o QR da expedição.');
}

// ---------- chegada: chegou? → corredor → vaga ----------
/** Vagas que já receberam gaiola hoje: vaga → a última rota que chegou nela. */
function vagasDoDia() {
  const m = new Map();
  for (const c of (EST && EST.cages) || []) if (c.st === 'ok' && c.vg && !(m.get(c.vg) && m.get(c.vg).tc > c.tc)) m.set(c.vg, c);
  return m;
}
const daRota = c => !!(M.g && M.g.rs && c.r.some(x => M.g.rs.indexOf(x) >= 0));
function viewChegou() {
  const G = M.g, gi = G.gaiola.info, de = gi && gi.cage ? `de ${gi.onde}` : online === false ? 'Sem conexão: a planilha confere depois' : 'Conferindo…';
  const sug = G.rs ? vagaSugerida((EST && EST.cages) || [], G.rs) : 0;        // a rota já chegou numa vaga hoje: um toque
  if (sug !== M.sugVista) { M.sugVista = sug; M.sugT = Date.now(); }           // o botão acabou de mudar: o toque logo em seguida não conta
  return `<div class="ask"><div class="ic">${ICON.out}</div><p>${esc(G.rs ? G.rot : 'A gaiola')} chegou na vaga?</p>
    <div class="gq"><span class="tag">${esc(G.gaiola.codigo)}</span><span>${esc(de)}</span></div>
    ${sug ? `<button type="button" class="big y" data-vaga="${sug}">Sim, na vaga ${sug}</button><button type="button" class="big n" data-act="chegou">Sim, em outra vaga</button>`
    : '<button type="button" class="big y" data-act="chegou">Sim, chegou</button>'}<button type="button" class="big n" data-act="cancelar">Não</button></div>`;
}
/** Vaga que parece engano (a rota já chegou em outra, ou a vaga tem outra rota): pergunta antes de gravar. */
function viewVagaConf() {
  return `<div class="ask"><div class="ic">${ICON.out}</div><p>Vaga ${M.vagaPend} para a ${esc(M.g.rot)}?</p><div class="avs">${esc(M.vagaAviso)}</div>
    <button type="button" class="big y" data-vaga="${M.vagaPend}">Sim, vaga ${M.vagaPend}</button><button type="button" class="big n" data-act="corredores">Outra vaga</button></div>`;
}
function escolherVaga(v) {
  if (M.view === 'vagaconf' && Date.now() - M.confT < 600) return;              // 2º toque de um toque duplo: o aviso tem de ser visto
  if (M.view === 'chegou' && Date.now() - (M.sugT || 0) < 500) return;
  const av = M.g.rs && M.view !== 'vagaconf' ? avisoVaga((EST && EST.cages) || [], M.g.rs, v) : '';
  M.corredor = corredorDa(v);
  if (av) { M.vagaPend = v; M.vagaAviso = av; M.view = 'vagaconf'; M.confT = Date.now(); beep('bad'); return render(); }
  ls.set('vol-corredor', M.corredor);
  return enviar('chegada', {vaga: v});
}
function viewCorredor() {
  const ult = ls.get('vol-corredor', -1), vd = vagasDoDia(), minhas = [...vd].filter(([, c]) => daRota(c)).map(([v]) => v);
  const bt = (c, i) => {
    const aqui = minhas.filter(v => v >= c.de && v <= c.ate);
    const nota = aqui.length ? `${M.g.rot} na vaga ${aqui.join(', ')}` : i === ult ? 'último usado' : `${c.ate - c.de + 1} vagas`;
    return `<button type="button" data-corredor="${i}"${aqui.length || i === ult ? ' class="ult"' : ''}><span>Vagas ${c.de} a ${c.ate}</span><small>${esc(nota)}</small></button>`;
  };
  return `<div class="ask"><p>Em qual corredor?</p><div class="op">${CORREDORES.map(bt).join('')}</div>
    <button type="button" class="big n" data-act="cancelar">Cancelar</button></div>`;
}
function viewVaga() {
  const c = CORREDORES[M.corredor], vd = vagasDoDia(), tiles = [];
  for (let v = c.de; v <= c.ate; v++) {
    const x = vd.get(v);
    tiles.push(`<button type="button" data-vaga="${v}"${x && daRota(x) ? ' class="sua"' : ''} aria-label="Vaga ${v}${x ? ', ' + esc(rotulo(x.r)) : ''}"><b>${v}</b>${x ? `<small>${esc(rotulo(x.r))}</small>` : ''}</button>`);
  }
  return `<div class="vagas"><div class="vh"><span class="plate">Vagas ${c.de} a ${c.ate}</span><span>Toque na vaga da <b>${esc(M.g.rot)}</b></span></div>
    <div class="piso"><div class="vg">${tiles.join('')}</div></div>
    <button type="button" class="big n" data-act="corredores">Outro corredor</button></div>`;
}
function viewExpedida(r) {
  const c = r.cage, p = r.resumo, conta = p ? `${p.chegou} de ${p.total} ${p.chegou === 1 ? 'chegou' : 'chegaram'}` : '';
  return `<div class="res verde"><div class="ic">${ICON.ok}</div><div class="rt">${esc(rotulo(c.r))}</div><div class="dest">Na vaga ${c.vg} · expedida</div>
    <div class="det">${esc([conta, r.detalhe].filter(Boolean).join(' · '))}</div>
    <div class="row">${r.evento ? '<button type="button" class="big n" data-act="desfazer">Desfazer</button>' : ''}<button type="button" class="big y" data-act="prox">Próxima gaiola</button></div>
    <div class="next"><i style="--ttl:${TTL_RAPIDO}ms"></i></div></div>`;
}
$('#card').addEventListener('click', e => {
  const cr = e.target.closest('[data-corredor]'); if (cr) { M.corredor = +cr.dataset.corredor; M.view = 'vaga'; return render(); }
  const vg = e.target.closest('[data-vaga]'); if (vg) return escolherVaga(+vg.dataset.vaga);
  const a = e.target.closest('[data-act]');
  if (a && (a.dataset.act === 'chegou' || a.dataset.act === 'corredores')) { M.view = 'corredor'; beep('tap'); render(); }
});
