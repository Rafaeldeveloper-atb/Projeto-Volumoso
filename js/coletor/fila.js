// Coletor · fila: cada bip passa por aqui. O resultado aparece na hora (a regra do script está em js/previsao.js) e a planilha
// recebe um bip por vez, na ordem, por trás: dá para bipar a próxima gaiola sem esperar.
// Sem rede, o bip fica guardado no aparelho e vai sozinho quando ela voltar. O reenvio leva o mesmo uid: a planilha não duplica.
// item: {acao, body, g: o código da gaiola, rs e rot: a rota, t0: a hora do bip, hora: 0 se ela é do relógio do aparelho (a da planilha
//        ainda não era conhecida), hid: a linha das últimas bipagens, cage: a gaiola prevista no stage, volta: a situação de antes da
//        chegada, alvo e de: o bip a desfazer, sei: 1 se a lista do dia já conta com ele, foi: 1 se já pode ter chegado à planilha,
//        off: 1 se não foi na hora, falhou: 1 se já tentou e não foi, viu: 1 se o resultado apareceu, perg: a pergunta que espera a pessoa}
'use strict';
let FILA = ls.get('vol-fila', []).map(x => {              // o que ficou de antes; o que falta num item antigo é completado
  const b = x.body || {}, q = gaiolaDe(b.gaiola);
  return Object.assign({g: q ? q.codigo : '', rot: q ? q.codigo : '', t0: b.t0 || 0, hora: 1, off: 1, falhou: 1}, x);
});
let enviando = null, MEU = {seq: 0, t: 0};               // MEU: o último bip daqui que a planilha gravou
const guardados = () => (FILA.some(x => x.off) ? FILA.length : 0);
const guardarFila = () => ls.set('vol-fila', FILA);
function tirarDaFila(x) { const i = FILA.indexOf(x); if (i >= 0) FILA.splice(i, 1); guardarFila(); }
function porNaFila(x) { x.off = online === false ? 1 : 0; x.falhou = 0; x.hora = HORA; FILA.push(x); guardarFila(); setNet(online); listasLogo(); filaEnviar(); }
let listaT = 0;
/** As listas mudam logo depois do resultado do bip: num dia cheio, desenhar as listas antes atrasaria a tela dele. */
function listasLogo() { if (!listaT) listaT = setTimeout(() => { listaT = 0; drawLista(); drawFaltam(); }, 60); }

// ---------- as gaiolas como ficam depois dos bips que ainda estão indo para a planilha ----------
const emUso = (cs, g) => { for (let i = cs.length - 1; i >= 0; i--) if (cs[i].g === g && (cs[i].st === 'arm' || cs[i].st === 'cam')) return cs[i]; return null; };
function gaiolasAgora() {
  const cs = ((EST && EST.cages) || []).slice(), trocar = (c, m) => { cs[cs.indexOf(c)] = Object.assign({}, c, m); };
  for (const x of FILA) {
    if (x.perg) continue;
    const c = emUso(cs, x.g);
    if (x.acao === 'stage') { if (!c && x.cage) cs.push(x.cage); }
    else if (x.acao === 'saida') { if (c) trocar(c, {st: 'cam', ts: x.t0}); }
    else if (x.acao === 'chegada') { if (c) trocar(c, {st: 'ok', tc: x.t0, vg: x.body.vaga}); }
    else if (x.de === 'stage') { if (c && c.st === 'arm') cs.splice(cs.indexOf(c), 1); }                                  // daqui para baixo, desfazer
    else if (x.de === 'saida') { if (c && c.st === 'cam') trocar(c, {st: 'arm', ts: 0}); }
    else if (!c) { const u = cs.filter(i => i.g === x.g && i.st === 'ok').pop(); if (u) trocar(u, {st: x.volta || 'cam', tc: 0, vg: 0}); }
  }
  return cs;
}
/** O que a planilha vai responder a este bip. null: só ela sabe (vai perguntar, recusar, ou a lista do dia ainda não chegou). */
function prever(x) {
  if (!EST) return null;
  const cs = gaiolasAgora(), c = emUso(cs, x.g);
  if (x.acao === 'stage') {
    const p = c ? null : preverStage(cs, x.rs, zonaDe(x.body.zona), !!x.body.confirmar);
    if (!p) return null;
    x.cage = {id: -x.t0, r: x.rs, side: p.side, rua: p.rua, area: p.area, pos: p.pos, st: 'arm', t: x.t0, ts: 0, tc: 0, seq: EST.seq + 1, ns: NOME, nsa: '', nc: '', g: x.g, vg: 0};
    return {status: 'ok', msg: `${rotulo(x.rs)} → ${ondeEsta(x.cage)}`, detalhe: p.detalhe, cage: x.cage};
  }
  if (!c || (x.acao === 'saida' && c.st !== 'arm')) return null;
  x.volta = c.st;
  return x.acao === 'saida' ? preverSaida(cs, c, x.t0) : preverChegada(cs, c, x.body.vaga, x.t0);
}
/** A gaiola como a planilha gravou entra na lista do dia, sem esperar a próxima consulta. */
function juntar(c, seq) {
  if (seq) MEU = {seq, t: Date.now()};
  if (!EST || !c) return;
  const i = EST.cages.findIndex(o => o.id === c.id);
  if (i < 0) EST.cages.push(c); else EST.cages[i] = c;
  if (seq === EST.seq + 1) EST.seq = seq;                 // nada de outro aparelho no meio: a lista já está em dia
}

// ---------- envio: um por vez, nunca duas vezes ao mesmo tempo ----------
// Um bip que espera a resposta da pessoa não segura os outros, e um Desfazer só vai depois de a planilha gravar o bip que ele desfaz.
async function filaEnviar() {
  if (enviando || parado) return;
  const x = FILA.find(i => !i.perg && !(i.alvo && FILA.some(j => j.hid === i.alvo)));
  if (!x) return;
  enviando = x;
  let r = null;
  try {
    if (!HORA) await atualizar();                         // o coletor abriu sem rede: primeiro a hora e o dia da planilha
    if (!HORA) throw ultimaFalha;
    if (FILA.indexOf(x) >= 0) r = await mandar(x);
  } catch (_) { enviando = null; return naoFoi(x); }
  enviando = null;
  if (r && FILA.indexOf(x) >= 0) respondeu(x, r);         // fora da fila: o dia recomeçou no meio do caminho
  setNet(online); filaEnviar();
}
async function mandar(x) {
  if (x.acao === 'desfazer' && !x.body.evento) return {status: 'ok'};    // o bip a desfazer não chegou a ser gravado
  if (!x.foi && navigator.onLine !== false) { x.foi = 1; guardarFila(); }
  const body = Object.assign({}, x.body, {t0: x.t0}), r = await api(x.acao, body);       // t0: bip de antes do novo dia não entra nele
  // stage guardado sem rede que a planilha quer confirmar (letra em outra rua, sombra com vaga): a gaiola já está lá, fica registrada
  return r.status === 'confirmar' && x.falhou ? api(x.acao, Object.assign(body, {confirmar: true})) : r;
}
setInterval(() => { if (FILA.length) filaEnviar(); }, 5000);
addEventListener('online', filaEnviar);
/** Não foi agora: tudo o que está na fila fica guardado no aparelho, e a tela diz por quê. */
function naoFoi(x) {
  if (saindo) return;                                     // a página fechou com o pedido no caminho: não é falta de rede
  for (const i of FILA) i.off = i.falhou = 1;
  guardarFila(); setNet(false); drawHist();
  if (M.esp && FILA.indexOf(M.esp) >= 0) mostrarOk(M.esp, null);
  else if (M.view === 'ok' && FILA.indexOf(M.res.x) >= 0) refazerOk(TTL.fila);
  if (!x.n) { x.n = 1; setTimeout(filaEnviar, 900); }     // a primeira tentativa de novo é logo; depois, a cada 5 s
}
function motivoDaFila() {
  const e = ultimaFalha, t = e && e.tipo;
  return t === 'limite' ? 'Já tem 10 aparelhos conectados: guardado no coletor, entra sozinho quando um aparelho sair.'
    : t === 'desligado' ? 'Desconectado pelo painel: guardado no coletor, envia quando conectar de novo.'
    : t === 'chave' || t === 'config' ? e.message : 'Sem conexão: guardado no coletor, envia quando a rede voltar.';
}

// ---------- a resposta da planilha ----------
function respondeu(x, r) {
  const naTela = M.esp === x, ok = r.status === 'ok', dia = DIA;
  if (r.status === 'confirmar') {                         // só o stage pergunta
    if (naTela) { tirarDaFila(x); histTirar(x.hid); M.esp = null; M.res = r; M.view = 'ask'; beep('bad'); return render(); }
    if (FILA.some(i => i.alvo === x.hid)) { FILA = FILA.filter(i => i !== x && i.alvo !== x.hid); guardarFila(); return listasLogo(); }      // já foi desfeito aqui: não há o que perguntar
    x.perg = r; guardarFila(); return avisarTarde();
  }
  tirarDaFila(x);
  if (x.acao === 'desfazer') {
    if (r.estado) novoEstado(r.estado);
    juntar(null, r.evento);
    if (!ok && DIA === dia) recusar(x, r.msg.replace(/ Não dá para desfazer\.$/, ''));
  } else if (ok) {
    for (const i of FILA) if (i.alvo === x.hid) i.body.evento = r.evento;       // já foi desfeito aqui: agora a planilha sabe qual
    juntar(r.cage, r.evento); anotar(x, r); guardarFila();
    const outroLugar = x.cage && r.cage && (x.cage.area !== r.cage.area || x.cage.rua !== r.cage.rua);
    if (naTela) mostrarOk(x, r.cage ? r : null);
    else if (M.view === 'ok' && M.res.x === x) { if (r.cage) M.res.r = r; refazerOk(); }
    if (outroLugar || (!naTela && !x.viu)) toast(`${r.msg}${r.detalhe ? ' · ' + r.detalhe : ''}`);
    acompanhar();                                         // a gaiola na tela pode ser esta mesma, no passo seguinte
  } else if (naTela) {
    histTirar(x.hid); M.esp = null; liberar(x);
    if (MOTIVOS_QR.indexOf(r.motivo) >= 0) telaVermelha(r.msg);
    else { M.view = 'scan'; M.step = x.acao === 'stage' ? 2 : 1; render(); erro(r.msg); }
  } else if (FILA.some(i => i.alvo === x.hid)) { FILA = FILA.filter(i => i.alvo !== x.hid); guardarFila(); }      // recusado, e já tinha sido desfeito aqui
  else if (r.motivo === 'outro-dia') { anotarFalha(x, r.msg); toast(`${x.rot}: ${r.msg}`); atualizar(); }
  else recusar(x, r.msg);
  listasLogo();
}

// ---------- resposta que chega depois: a planilha recusou um bip que já tinha aparecido como feito, ou quer confirmar ----------
// O aviso abre por cima de tudo e espera o toque; o que estava na tela (a rota que a pessoa digitava) continua embaixo.
let RECUSAS = [], tardeT = 0;                            // RECUSAS: [{rot, msg, desf: 1 se era um Desfazer}]
function recusar(x, msg) {
  const desf = x.acao === 'desfazer' ? 1 : 0;
  anotarFalha(x, desf ? 'não deu para desfazer' : msg); fecharOk(x); liberar(x); RECUSAS.push({rot: x.rot, msg, desf}); avisarTarde(); atualizar();
}
/** O resultado deste bip ainda está na tela, e ele não valeu: volta para o visor. */
function fecharOk(x) { if (M.view === 'ok' && M.res.x === x) reset(); }
function avisarTarde() {
  const e = $('#tarde'), p = FILA.find(x => x.perg);
  if (!p && !RECUSAS.length) {
    e.hidden = true;
    const i = !$('#rota').hidden ? $('#rotaV') : !$('#dig').hidden ? $('#digV') : null;
    return i ? i.focus() : focusWedge();
  }
  e.firstElementChild.innerHTML = p ? viewAsk(p.perg) : `<div class="res vermelha"><div class="ic">${ICON.x}</div><div class="rt">${RECUSAS.every(r => r.desf) ? 'Não deu para desfazer' : 'Não entrou na planilha'}</div>
    <ul class="rec">${RECUSAS.map(r => `<li><b>${esc(r.rot)}</b>${esc(r.msg)}</li>`).join('')}</ul><button type="button" class="big y" data-act="ok">OK</button></div>`;
  e.hidden = false; tardeT = Date.now(); beep('bad');
  if (document.activeElement) document.activeElement.blur();
  focusWedge();
}
$('#tarde').addEventListener('click', e => {
  const a = e.target.closest('[data-act]'), p = FILA.find(x => x.perg);
  if (!a || Date.now() - tardeT < 500) return;            // o toque que já vinha antes do aviso aparecer não decide nada
  if (a.dataset.act === 'ok') RECUSAS = [];
  else if (p && a.dataset.act === 'sim') { p.perg = null; p.body.confirmar = true; prever(p); guardarFila(); filaEnviar(); }
  else if (p) { tirarDaFila(p); anotarFalha(p, 'não foi guardada'); fecharOk(p); liberar(p); toast(`${p.rot} não foi guardada. Bipe a gaiola de novo na rua certa.`); listasLogo(); }
  avisarTarde();
});

// ---------- desfazer: o que ainda não foi sai da fila; o que já foi (ou está indo) é desfeito na planilha, na ordem ----------
function desfazer(hid, calado) {
  const h = HIST.find(i => i.id === hid), x = FILA.find(i => i.hid === hid);
  if (!h) return;
  if (HIST.find(i => i.g === h.g && i.st !== 'w') !== h) return toast('Essa gaiola já mudou de situação; não dá para desfazer.');
  if (!calado) toast(`Desfeito: ${h.rot} ${h.kind === 'stage' ? h.msg : String(h.msg || '').split(' · ')[0]}`);
  h.st = 'w'; h.msg = calado ? 'mudou de vaga' : 'desfeito';
  ULT = null; cool.clear(); suprimir(h.raw, 3000, 1);      // a câmera ainda vê o mesmo QR: ele só conta de novo depois de sair da frente dela
  if (x && (x.perg || (!x.foi && enviando !== x))) { tirarDaFila(x); setNet(online); listasLogo(); if (x.perg) avisarTarde(); }
  else porNaFila({acao: 'desfazer', body: {uid: API.novoUid(), evento: h.evento || 0, comEstado: true}, alvo: hid, de: h.kind, volta: h.volta, g: h.g, rot: h.rot, sei: 1, t0: Date.now() + DRIFT});
  drawHist();
}
