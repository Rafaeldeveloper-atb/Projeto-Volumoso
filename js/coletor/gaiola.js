// Coletor · QR da gaiola: o que vem depois do primeiro bip (os 600 códigos do servidor/Codigo.gs).
//   Stage:   QR da gaiola → rota digitada → QR da rua ou da sombra.
//   Saída:   QR da gaiola → QR da expedição.
//   Chegada: QR da gaiola → tela verde. A vaga é escolhida só na primeira gaiola da rota; as próximas vão sozinhas para ela.
//            Rota que está em mais de uma vaga: mostra as vagas dela. Vaga que parece engano pede confirmação.
// Qualquer outro QR no primeiro bip dá a tela vermelha e não grava nada.
'use strict';
// respostas do script que são de gaiola errada: vão para a tela vermelha
const MOTIVOS_QR = ['nao-gaiola', 'gaiola-ocupada', 'gaiola-livre', 'ja-saiu', 'coletor-antigo', 'expedicao'];

// ---------- tela vermelha: nada é gravado ----------
function telaVermelha(titulo, texto) {
  const depois = M.espera && gaiolaDe(M.espera.raw) ? M.espera : null;      // na Chegada: a próxima gaiola já tinha sido bipada
  $('#rota').hidden = true; comecar();
  M.espera = depois; M.view = 'bloq';
  M.res = {titulo, texto: texto || (depois ? 'A outra gaiola que você bipou entra depois do OK.' : '')};
  beep('bad'); render();
}
function viewBloq(r) {
  return `<div class="res vermelha" role="alert"><div class="ic">${ICON.x}</div><div class="rt">${esc(r.titulo)}</div>
    ${r.texto ? `<div class="det">${esc(r.texto)}</div>` : ''}<button type="button" class="big y" data-act="prox">OK</button></div>`;
}

// ---------- primeiro bip: só o QR colado na gaiola vale ----------
function aoGaiola(raw, src) {
  const gq = gaiolaDe(raw);
  if (!gq) {
    if (src === 'camera') suprimir(raw, 8000, 1);
    return pareceZona(raw) ? telaVermelha('Você bipou um Stage Zone', 'Primeiro bipe o QR da gaiola.')
      : expedicaoDe(raw) ? telaVermelha('Esse é o QR da expedição', 'Primeiro bipe o QR da gaiola.') : telaVermelha('Bipe o QR da gaiola');
  }
  const G = M.g = {codigo: gq.codigo, raw, rs: null, rot: gq.codigo, t: Date.now()};
  placa = {raw: '', t: 0}; tirarErro(); completar(G);
  const e = gaiolaErrada(gaiolasAgora(), G.codigo, M.mode), meus = FILA.filter(x => x.g === G.codigo);
  if (e && meus.length && meus.every(x => x.sei)) return telaVermelha(e);   // quem bipou foi este aparelho mesmo, agora há pouco
  if (e && !meus.length && online !== false && (EST || M.mode === 'chegada')) return conferir(G);
  seguir();                                                                 // o que só a planilha sabe, ela confere quando o bip chegar lá
}
/** Saída e Chegada: a rota vem da gaiola que está no stage ou a caminho (ou do bip daqui que a planilha ainda não respondeu).
 *  No Stage, quem diz é a pessoa. */
function completar(G) {
  if (M.mode === 'stage') return;
  const c = emUso(gaiolasAgora(), G.codigo), x = c ? null : FILA.filter(i => i.g === G.codigo && i.rs).pop(), rs = c ? c.r : x && x.rs;
  if (rs) { G.rs = rs; G.rot = rotulo(rs); }
}
/** Pela lista do dia, a gaiola não serve para este passo: antes da tela vermelha, vê se outro aparelho mexeu nela agora. */
function conferir(G) {
  M.view = 'busy'; passo(); render();
  atualizar().then(() => {
    if (M.g !== G || M.view !== 'busy') return;                            // já bipou outra coisa
    completar(G);
    const e = EST && online ? gaiolaErrada(gaiolasAgora(), G.codigo, M.mode) : '';
    if (e) return telaVermelha(e);
    M.view = 'scan'; seguir(); retomar();                                   // sem conexão: segue, e a planilha confere quando o bip chegar
  });
}
function seguir() {
  if (M.mode === 'chegada') return decidirVaga();
  passo();
  if (M.mode === 'stage') return abrirRota();
  M.step = 2; render();
}

// ---------- stage: a rota da gaiola, digitada ----------
function abrirRota() {
  $('#rotaG').innerHTML = `<span class="tag">${esc(M.g.codigo)}</span>`;
  const i = $('#rotaV'); i.value = ''; $('#rotaE').hidden = true;
  $('#rota').hidden = false; render();
  setTimeout(() => i.focus(), 60);
}
function confirmarRota() {
  if ($('#rota').hidden) return;                                            // a janela fechou com o Enter já no caminho
  if (!M.g) return reset();
  const i = $('#rotaV'), v = i.value.trim(), gq = gaiolaDe(v), nao = m => { $('#rotaE').textContent = m; $('#rotaE').hidden = false; beep('bad'); };
  if (gq || /[{}"]/.test(v) || zonaDe(v) || expedicaoDe(v)) {            // o leitor bipou um QR dentro do campo da rota
    i.value = '';
    if (gq && gq.codigo === M.g.codigo) return;                            // a mesma gaiola de novo (bip duplo): ignora
    return nao(gq ? 'Esse é o QR de outra gaiola. Digite a rota (ex.: VC4).' : pareceZona(v) ? 'Isso é um Stage Zone. Primeiro digite a rota (ex.: VC4).' : 'Digite a rota (ex.: VC4).');
  }
  const rs = lerEtiqueta(v);
  if (pareceZona(v) || !rs.length || !rs.every(x => ROTA_RE.test(x))) return nao(pareceZona(v) ? 'Isso é um Stage Zone. Digite a rota (ex.: VC4).' : 'Digite a rota (ex.: VC4).');
  M.g.rs = rs; M.g.rot = rotulo(rs);
  $('#rota').hidden = true; M.step = 2; render();
}
$('#rota').addEventListener('click', e => { if (e.target === $('#rota') || e.target.closest('[data-close]')) reset(); });
$('#rotaOk').onclick = confirmarRota;
$('#rotaV').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); confirmarRota(); } });
/** Onde a rota (ou a letra dela) já está hoje, para levar a gaiola para a rua certa. */
function lugarDaRota(G) {
  if (!EST) return online === false ? 'Sem conexão: a planilha confere depois' : 'Conferindo…';
  const cs = gaiolasAgora(), f = G.rs.map(x => resumoDaRota(cs, x).faltam[0]).filter(Boolean)[0], l = letraDe(G.rs[0]);
  const c = !f && l && cs.find(i => i.st === 'arm' && i.r.some(x => letraDe(x) === l));
  return f ? `Já tem gaiola na ${f.onde}` : c ? `${l} está na Rua ${c.rua} · Lado ${c.side}` : 'Rota nova';
}

// ---------- saída: depois do QR da gaiola, o QR da expedição ----------
function aoExpedicao(raw, src) {
  if (expedicaoDe(raw)) return bipar('saida', {expedicao: raw});
  const gq = gaiolaDe(raw);
  if (gq && gq.codigo === M.g.codigo) { if (src !== 'camera' && Date.now() - M.g.t > 1500) erro('Essa gaiola já foi bipada. Agora bipe o QR da expedição.'); return; }
  if (src === 'camera') suprimir(raw, 8000, 2);
  if (gq) return erro('Esse é o QR de outra gaiola. Bipe o QR da expedição.', raw);
  erro(pareceZona(raw) ? 'Isso é um Stage Zone. Bipe o QR da expedição.' : 'Bipe o QR da expedição.');
}
/** De onde a gaiola sai e, quando a rota já tem vaga hoje, para onde ela vai. */
function deOnde(G) {
  const c = emUso(gaiolasAgora(), G.codigo), v = c ? vagasDe(c.r) : '';
  return c ? `de ${ondeEsta(c)}${v ? ` → ${v}` : ''}` : online === false ? 'Sem conexão: a planilha confere depois' : 'Conferindo…';
}
/** "vaga 45", "vagas 45 e 46"; vazio quando a rota ainda não chegou em nenhuma hoje. */
function vagasDe(rs) {
  const vs = vagasDaRota(gaiolasAgora(), rs).map(v => v.vg).sort((a, b) => a - b), u = vs.pop();
  return !u ? '' : vs.length ? `vagas ${vs.join(', ')} e ${u}` : `vaga ${u}`;
}

// ---------- chegada: a vaga da rota (as vagas que ela já tem hoje, ou o corredor e a vaga) ----------
function decidirVaga() {
  const G = M.g, cs = gaiolasAgora(), v = G.rs ? vagaCerta(cs, G.rs) : 0;
  if (v) return chegar(v);
  if (!G.rs || !vagasDaRota(cs, G.rs).length) { beep('tap'); return abrirVagas(); }
  M.view = 'opcoes'; beep('tap'); render();
}
function chegar(v, mao) {
  const t = M.troca;
  ls.set('vol-corredor', {i: corredorDa(v), ini: DIA});
  if (t) { M.troca = null; desfazer(t.hid, true); }                         // "Outra vaga" na tela verde: sai da primeira e entra na nova
  bipar('chegada', {vaga: v}, mao);
}
/** "Outra vaga" (na tela verde ou no detalhe do bip): escolhe de novo a vaga de uma gaiola que já chegou. h: a linha do bip. */
function trocarVaga(h) {
  const cs = gaiolasAgora();
  if (emUso(cs, h.g) || HIST.find(i => i.g === h.g && i.st !== 'w') !== h) return toast('Essa gaiola já mudou de situação; não dá para trocar a vaga.');
  const c = cs.filter(i => i.g === h.g && i.st === 'ok').pop();             // sem rede, a lista pode não conhecer a gaiola: vale o que o bip disse
  comecar();
  M.g = {codigo: h.g, raw: h.raw, rs: c ? c.r : null, rot: c ? rotulo(c.r) : h.rot, t: Date.now()}; M.troca = {hid: h.id, vg: c ? c.vg : h.vaga};
  abrirVagas();
}
/** As vagas do último corredor usado hoje neste aparelho; na primeira vez do dia, os quatro corredores. */
function abrirVagas() {
  const u = ls.get('vol-corredor', null), i = u && u.ini === DIA && CORREDORES[u.i] ? u.i : -1;
  M.corredor = i; M.view = i < 0 ? 'corredor' : 'vaga'; render();
}
function escolherCorredor(i) {
  const aba = M.view === 'vaga';
  M.corredor = i; M.view = 'vaga';
  if (aba) remendar(viewVaga()); else render();
}
const daRota = c => !!(M.g && M.g.rs && c.r.some(x => M.g.rs.indexOf(x) >= 0));
/** Vaga que parece engano (a rota já chegou em outra, ou a vaga tem outra rota): pergunta antes de gravar. */
function escolherVaga(v) {
  if (cedo()) return;
  const G = M.g, cs = gaiolasAgora(), pergunta = G.rs && (M.view === 'corredor' || M.view === 'vaga');
  const av = pergunta ? avisoVaga(M.troca ? cs.filter(c => !daRota(c)) : cs, G.rs, v) : '';
  if (!av) return chegar(v, true);
  M.pend = {v, av}; M.view = 'vagaconf'; beep('bad'); render();
}
/** Vagas que já receberam gaiola hoje: vaga → a última que chegou nela. */
function vagasDoDia() {
  const m = new Map();
  for (const c of gaiolasAgora()) if (c.st === 'ok' && c.vg && !(m.get(c.vg) && m.get(c.vg).tc > c.tc)) m.set(c.vg, c);
  return m;
}
const btCancelar = () => `<button type="button" class="big n" data-act="cancelar">${M.troca ? `Deixar na vaga ${M.troca.vg}` : 'Cancelar'}</button>`;
function viewOpcoes() {
  return `<div class="ask"><p>Em qual vaga ficou a ${esc(M.g.rot)}?</p><div class="op" data-p="op">${vagasDaRota(gaiolasAgora(), M.g.rs).sort((a, b) => a.vg - b.vg).map(v =>
    `<button type="button" data-vaga="${v.vg}"><span>Vaga ${v.vg}</span><small>${esc(v.r)} · ${v.n} ${v.n === 1 ? 'gaiola' : 'gaiolas'}</small></button>`).join('')}</div>
    <button type="button" class="big n" data-act="corredores">Outra vaga</button>${btCancelar()}</div>`;
}
function viewCorredor() {
  const minhas = Array.from(vagasDoDia()).filter(([, c]) => daRota(c)).map(([v]) => v);
  const bt = (c, i) => {
    const aqui = minhas.filter(v => v >= c.de && v <= c.ate);
    return `<button type="button" data-corredor="${i}"${aqui.length ? ' class="ult"' : ''}><span>Vagas ${c.de} a ${c.ate}</span><small>${esc(aqui.length ? `${M.g.rot} na vaga ${aqui.join(', ')}` : `${c.ate - c.de + 1} vagas`)}</small></button>`;
  };
  return `<div class="ask"><p data-p="tit">Em qual corredor ficou a ${esc(M.g.rot)}?</p><div class="op" data-p="op">${CORREDORES.map(bt).join('')}</div>${btCancelar()}</div>`;
}
function viewVaga() {
  const c = CORREDORES[M.corredor], vd = vagasDoDia(), q = [];
  for (let v = c.de; v <= c.ate; v++) {
    const x = vd.get(v);
    q.push(`<button type="button" data-vaga="${v}"${x && daRota(x) ? ' class="sua"' : ''} aria-label="Vaga ${v}${x ? ', ' + esc(rotulo(x.r)) : ''}"><b>${v}</b>${x ? `<small>${esc(rotulo(x.r))}</small>` : ''}</button>`);
  }
  return `<div class="vagas"><div class="vh"><span class="plate" data-p="tit">${quebra(M.g.rot)}</span><span>Em qual vaga ela ficou?</span></div>
    <div class="abas" role="group" aria-label="Corredor" data-p="abas">${CORREDORES.map((k, i) => `<button type="button" data-corredor="${i}" aria-pressed="${i === M.corredor}">${k.de} a ${k.ate}</button>`).join('')}</div>
    <div class="piso"><div class="vg" data-p="vg">${q.join('')}</div></div>${btCancelar()}</div>`;
}
function viewVagaConf() {
  return `<div class="ask"><div class="ic">${ICON.out}</div><p>Vaga ${M.pend.v} para a ${esc(M.g.rot)}?</p><div class="avs">${esc(M.pend.av)}</div>
    <button type="button" class="big y" data-vaga="${M.pend.v}">Sim, vaga ${M.pend.v}</button><button type="button" class="big n" data-act="corredores">Outra vaga</button></div>`;
}
