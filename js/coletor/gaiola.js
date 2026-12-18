// Coletor · QR da gaiola: o fluxo com o QR colado em cada gaiola (os 600 códigos do servidor/Codigo.gs).
//   Stage:   QR da gaiola → rota digitada → QR da rua ou da sombra.
//   Saída:   QR da gaiola → QR da expedição.
//   Chegada: QR da gaiola → "chegou?" → corredor → vaga → tela verde (a gaiola sai do painel e da expedição).
// QR errado (placa da rota do cliente, stage zone ou expedição fora de hora) mostra a tela vermelha e não grava nada.
// Com o QR obrigatório desligado no painel, a placa da rota ainda vale: é o fluxo de fluxo.js, que não muda.
'use strict';
const qrObrigatorio = () => !!(EST && EST.qr);
// respostas do script que são de QR errado ou de gaiola no estado errado: vão para a tela vermelha
const MOTIVOS_QR = ['nao-gaiola', 'gaiola-ocupada', 'gaiola-livre', 'ja-saiu', 'exige-qr', 'coletor-antigo', 'expedicao'];

// ---------- tela vermelha: nada é gravado ----------
function telaVermelha(titulo, texto) {
  $('#rota').hidden = true;
  clearTimeout(autoT);
  M.res = {titulo, texto: texto || ''}; M.view = 'bloq'; M.busy = false; M.uid = null; M.g = null; M.step = 1;
  beep('bad'); render();
}
function viewBloq(r) {
  return `<div class="res vermelha" role="alert"><div class="ic">${ICON.x}</div><div class="rt">Bloqueado</div><div class="dest">${esc(r.titulo)}</div>
    ${r.texto ? `<div class="det">${esc(r.texto)}</div>` : ''}<button type="button" class="big y" data-act="prox">Entendi</button></div>`;
}
/** O que veio no lugar do QR da gaiola: [título, o que fazer]. */
function qrErrado(raw, src) {
  if (expedicaoDe(raw)) return ['Esse é o QR da expedição', 'Primeiro bipe o QR colado na gaiola.'];
  const z = zonaDe(raw);
  if (z) return [`Esse é o QR da ${z.label}`, 'Primeiro bipe o QR colado na gaiola.'];
  if (src === 'digitado') return ['Isso não é o código de uma gaiola', 'Digite o código que está no QR da gaiola (ex.: G-2Z76X).'];
  const rs = lerEtiqueta(raw).filter(x => ROTA_RE.test(x));
  if (rs.length) return [`Esse QR é da placa da rota ${rotulo(rs)}`, 'A placa é do cliente. Bipe o QR colado na gaiola.'];
  return ['Esse QR não é de gaiola', 'Bipe o QR colado na gaiola.'];
}

// ---------- o QR da gaiola foi bipado ----------
async function aoQRGaiola(gq, raw) {
  const G = {gaiola: {codigo: gq.codigo, raw, info: null}, raw: '', rs: null, rot: gq.codigo, info: null};
  M.g = G; M.dupOk = false; ok();
  if (M.mode === 'stage') abrirRota();
  else if (M.mode === 'saida') { M.step = 2; render(); }
  else { M.view = 'chegou'; beep('tap'); render(); }
  let info;
  try { info = await api('gaiola', {raw}); } catch (_) { if (M.g === G && M.view !== 'bloq') render(); return; }   // sem conexão: a planilha confere quando o bip chegar
  const antes = M.view === 'scan' || M.view === 'chegou' || M.view === 'corredor' || M.view === 'vaga';
  if (M.g !== G || !antes) return;                                         // já bipou outra coisa ou já enviou
  G.gaiola.info = info;
  if (info.cage && M.mode !== 'stage') { G.rs = info.cage.r; G.rot = info.rotulo; }
  if (M.mode === 'stage' && info.ocupada) return telaVermelha(info.ocupada);
  if (M.mode === 'saida' && (info.fora || info.cage.st !== 'arm')) return telaVermelha(info.fora || info.ocupada);
  if (M.mode === 'chegada' && info.fora) return telaVermelha(info.fora);
  render();
}

// ---------- stage: a rota da gaiola, digitada (ou a placa bipada dentro do campo) ----------
function abrirRota() {
  $('#rotaG').innerHTML = `<span class="tag">${esc(M.g.gaiola.codigo)}</span><span>QR da gaiola lido. Agora, a rota que vai nela.</span>`;
  const i = $('#rotaV'); i.value = ''; $('#rotaE').hidden = true;
  $('#rota').hidden = false; render();
  setTimeout(() => i.focus(), 60);
}
function fecharRota() { $('#rota').hidden = true; reset(); }
function confirmarRota() {
  const v = $('#rotaV').value.trim(), rs = lerEtiqueta(v);
  if (!rs.length || !rs.every(x => ROTA_RE.test(x))) { $('#rotaE').textContent = 'Digite a rota como está na placa (ex.: VC1).'; $('#rotaE').hidden = false; beep('bad'); return; }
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
  const z = zonaDe(raw);
  erro(z ? `Esse é o QR da ${z.label}. Na saída, bipe o QR da expedição.` : 'Isso não é o QR da expedição. Bipe o QR da expedição.');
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
  return `<div class="ask"><div class="ic">${ICON.out}</div><p>${esc(G.rs ? G.rot : 'A gaiola')} chegou na vaga?</p>
    <div class="gq"><span class="tag">${esc(G.gaiola.codigo)}</span><span>${esc(de)}</span></div>
    <button type="button" class="big y" data-act="chegou">Sim, chegou</button><button type="button" class="big n" data-act="cancelar">Não</button></div>`;
}
function viewCorredor() {
  const ult = ls.get('vol-corredor', -1), vd = vagasDoDia(), minhas = [...vd].filter(([, c]) => daRota(c)).map(([v]) => v);
  const bt = (c, i) => {
    const aqui = minhas.filter(v => v >= c.de && v <= c.ate);
    const nota = aqui.length ? `${M.g.rot} na vaga ${aqui.join(', ')}` : i === ult ? 'último usado' : `${c.ate - c.de + 1} vagas`;
    return `<button type="button" data-corredor="${i}"${aqui.length || i === ult ? ' class="ult"' : ''}><span>Vagas ${c.de} a ${c.ate}</span><small>${esc(nota)}</small></button>`;
  };
  return `<div class="ask"><p>Em qual corredor está a vaga?</p><div class="op">${CORREDORES.map(bt).join('')}</div>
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
  const vg = e.target.closest('[data-vaga]'); if (vg) { ls.set('vol-corredor', M.corredor); return enviar('chegada', {vaga: +vg.dataset.vaga}); }
  const a = e.target.closest('[data-act]');
  if (a && (a.dataset.act === 'chegou' || a.dataset.act === 'corredores')) { M.view = 'corredor'; beep('tap'); render(); }
});
