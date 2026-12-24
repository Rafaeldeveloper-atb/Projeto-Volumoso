// Painel · ao vivo: a conversa com a planilha (sempre por js/api.js), o selo "Ao vivo" e a consulta a cada 2 s.
// Cada bip de qualquer coletor chega aqui: a gaiola cai no lugar dela, sai para a vaga ou chega.
'use strict';
const INTERVALO = 2000;                    // consulta a cada 2 s; com a aba do painel escondida, um sinal de vida por minuto
const PANEL_ID = 'painel-' + Math.random().toString(36).slice(2, 8);
// O computador tem um ID guardado no navegador: várias abas do painel no mesmo computador contam como um computador.
const PC_ID = (() => { try { let v = localStorage.getItem('vol-pc'); if (!v) { v = Math.random().toString(36).slice(2, 10).toUpperCase(); localStorage.setItem('vol-pc', v); } return v; }
  catch (_) { return 'PC' + Math.random().toString(36).slice(2, 8).toUpperCase(); } })();
const MSG_CHAVE_PAINEL = 'Chave inválida. Abra o painel pelo link da aba Painel da planilha.';
const LEITURAS = ['estado', 'rota'];
let DEVS = 0, APS = [], PCS = 0, SEM = [], DRIFT = 0, pollT = 0, pollOcupado = false, avisoPoll = '', falha = null;
const fmtDia = d => d ? String(d).split('-').reverse().join('/') : '—';
const ha = t => { const m = Math.max(0, Math.round((Date.now() + DRIFT - t) / 60000)); return m < 1 ? 'agora' : m < 60 ? `há ${m} min` : `há ${Math.floor(m / 60)} h ${m % 60} min`; };

// Devolve a resposta do script ({status: 'erro', msg} quando ele recusa, ex.: sistema ocupado) ou null sem conexão.
async function api(acao, body) {
  const dados = Object.assign({dev: PANEL_ID, nome: 'Painel', origem: 'painel', pc: PC_ID}, body || {});
  try {
    const r = await (LEITURAS.includes(acao) ? API.consultar(acao, dados) : API.gravar(acao, dados));
    falha = null;
    if (r && r.agora) DRIFT = r.agora - Date.now();
    return r;
  } catch (e) {
    if (e.tipo === 'servidor') { falha = null; return {status: 'erro', msg: e.message}; }
    falha = e; return null;
  }
}
const motivoFalha = () => !falha ? API.MSG.rede : falha.tipo === 'chave' ? MSG_CHAVE_PAINEL : API.MSG[falha.tipo] || API.MSG.rede;
function avisarFalha() { toast(motivoFalha(), '', null, true); }
const semRede = () => !falha || falha.tipo === 'rede' || falha.tipo === 'tempo';

function aplicarEstado(d) {
  const vis = d.cages.filter(c => c.area !== 'n');
  SEM = d.cages.filter(c => c.area === 'n');
  S = {cages: vis.map(c => Object.assign({}, c)), expLog: [], seq: d.seq, dia: d.dia, ini: d.ini || 0, ev: d.ev || null};   // ini: quando o dia começou; ev: os últimos bips (null até a planilha responder)
  for (const c of vis) if (c.st === 'ok') for (const code of c.r) S.expLog.push({code, side: c.side, rua: c.rua, area: c.area, t: c.tc, vg: c.vg || 0});
  if (typeof d.devs === 'number') DEVS = d.devs;
  if (Array.isArray(d.aps)) APS = d.aps;
  if (typeof d.pcs === 'number') PCS = d.pcs;
  atualizarExpN();
}
const MAX_APARELHOS = 10;                       // igual ao do script (servidor/Codigo.gs): mais que isso, o 11º espera a vez
/** Selo do alto: "Ao vivo · 2 computadores conectados" (os computadores com o painel aberto). Os coletores ficam no Conectar. */
function setLive(on) {
  $('#bLive').classList.toggle('off', !on);
  const pcs = PCS ? `${PCS} ${PCS === 1 ? 'computador conectado' : 'computadores conectados'}` : '';
  $('#liveT').textContent = !on ? (falha && falha.tipo === 'chave' ? 'Chave inválida' : falha && falha.tipo === 'config' ? 'Falta configurar' : 'Reconectando…')
    : pcs ? `Ao vivo · ${pcs}` : 'Ao vivo';
  $('#liveN').innerHTML = on && PCS ? `${ICO_PC}${PCS}` : '';                 // na tela estreita: o ícone e o número
  $('#bLive').title = $('#liveT').textContent;
  desenharAparelhos();
}
// Fim da abertura: liga a consulta e, se a primeira leitura falhou, avisa o motivo.
function iniciarAoVivo(est) {
  const ok = !!(est && Array.isArray(est.cages));
  setLive(ok); agendar();
  if (!ok) toast(est && est.msg ? est.msg : semRede() ? 'Sem conexão com a planilha. Tentando de novo…' : motivoFalha(), '', null, true);
}
// Um bip que chega com o dedo ou o botão do mouse apertado espera soltar (1,6 s no máximo): redesenhar no meio trocaria o botão, e o
// clique não valeria.
let apertando = 0, toques = 0;                            // apertando: o número do toque que ainda não soltou
addEventListener('pointerdown', () => { apertando = ++toques; }, true);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { const n = toques; setTimeout(() => { if (apertando === n) apertando = 0; }); }, true);
async function soltar() { for (let i = 0; apertando && i < 40; i++) await new Promise(ok => setTimeout(ok, 40)); apertando = 0; }
async function consultar() {
  if (pollOcupado || gravando) return;                  // o painel está gravando: a resposta da gravação já traz o dia
  pollOcupado = true;
  try {
    const d = await api('estado', {desde: S ? S.seq : null});
    await soltar();
    // o painel gravou enquanto a consulta estava no caminho: essa resposta é de antes e apagaria o que ele acabou de mostrar
    if (gravando || (S && d && Array.isArray(d.cages) && d.seq < S.seq)) return;
    if (!d || d.status === 'erro') {                    // sem rede: só o selo muda; chave ou erro do script: avisa uma vez
      setLive(false);
      const aviso = d ? d.msg : semRede() ? '' : motivoFalha();
      if (aviso && aviso !== avisoPoll) toast(aviso, '', null, true);
      avisoPoll = aviso; return;
    }
    avisoPoll = '';
    if (d.igual) { if (typeof d.devs === 'number') DEVS = d.devs; if (Array.isArray(d.aps)) APS = d.aps; if (typeof d.pcs === 'number') PCS = d.pcs; setLive(true); return; }
    if (Array.isArray(d.cages)) { aoMudar(d); setLive(true); }
  } finally { pollOcupado = false; }
}
// A próxima consulta sai 2 s depois do início da anterior: um bip aparece no painel em até 2 s mais o tempo da resposta.
function agendar(espera = INTERVALO) {
  clearTimeout(pollT);
  const oculto = document.hidden;                // aba escondida: um sinal de vida por minuto (o computador continua contado)
  pollT = setTimeout(async () => { const t0 = Date.now(); try { await consultar(); } finally { agendar(Math.max(0, INTERVALO - (Date.now() - t0))); } }, oculto ? 60000 : espera);
}
document.addEventListener('visibilitychange', () => { if (booted && !document.hidden) agendar(0); });
// Fechou o painel: o computador sai da conta na hora (indo para outra página e voltando pelo "voltar", continua).
addEventListener('pagehide', e => { if (!e.persisted) API.avisar('presenca', {dev: PANEL_ID, origem: 'painel', pc: PC_ID, ev: 'sair'}); });
const quem = e => e.nome || (e.origem === 'painel' ? 'painel' : 'coletor');
/** O dia da planilha é outro: a hora em que ele começou mudou (vale mesmo depois de muitos bips no dia novo). No script antigo, sem
 *  essa hora, vale o aviso de novo dia nos eventos. */
const mudouDia = d => !!S && ((!!S.dia && d.ini > S.ini) || (S.seq >= 0 && (d.ev || []).some(e => e.tipo === 'novo-dia' && e.seq > S.seq)));
/** Fecha todas as janelas que estiverem abertas: o que um aviso abre, e o novo dia, nunca ficam por trás de uma delas. */
function fecharJanelas() {
  closeStage(); fecharAlerta(); fecharChegada(); if (!$('#tudo').hidden) closeTudo();      // o Ver tudo também arruma o endereço
  for (const j of ['#exped', '#vagas', '#con', '#cons']) $(j).hidden = true;
}
/** Começou um novo dia, aqui ou em outro aparelho: o painel volta ao começo, como se tivesse acabado de abrir. Some tudo o que era do
 *  dia que acabou: todas as janelas, a letra e a ordem da Expedição, os filtros, a busca, o corredor lembrado, a rota aberta. */
function recomecarDia(estado) {
  previsoes.clear(); aplicarEstado(estado);
  fecharJanelas();
  conPasso = ''; apsAberto = false; apRen = apDesl = '';
  expTab = 'and'; expOrd = expVolta = 'rota'; menuOrd = false; sortBy = 'B'; vagCorr = -1; selId = 0;
  q.value = ''; q.blur(); sug.hidden = true; verRotas = false; novas.clear();
  esquecerCorredor();
  go({v: 'home'}); syncSprites('anim'); redesenharFolhas();
  toast('Novo dia: mapa limpo');
}
function aoMudar(d) {
  const antes = S ? S.seq : 0, novos = (d.ev || []).filter(e => e.seq > antes), primeira = !S || S.seq < 0;
  if (mudouDia(d)) { recomecarDia(d); return; }
  const rua = ruaAberta(); aplicarEstado(d);
  if (primeira) { render(); syncSprites('anim'); redesenharFolhas(); return; }      // o painel abriu sem rede: o dia chega inteiro, sem avisar bips antigos
  for (const e of novos) if (e.tipo === 'stage' && !e.desfeito && e.ids.length) mostrarNova(e.ids[0]);
  render(); if (rua && ruaAberta() && ruaAberta() !== rua && !novos.some(e => e.tipo === 'saida')) irJunto();      // a rota aberta foi parar em outra rua (desfizeram e stagearam de novo). Numa saída o mapa espera: é ali que a gaiola está andando
  const outros = novos.filter(e => e.dev !== PANEL_ID);
  const voos = outros.filter(e => e.tipo === 'stage' && e.prev && e.cage && e.cage.side);
  for (const e of voos) flyArc(slotOf(e.prev), slotOf(e.cage));
  setTimeout(() => {
    syncSprites('anim');
    for (const e of outros) {
      if (e.tipo === 'stage' && e.cage && e.cage.side) ring(slotOf(e.cage));
      if (e.tipo === 'saida') { const c = S.cages.find(x => x.id === e.ids[0]); if (c && c.side) ring(slotOf(c)); }
    }
  }, voos.length ? 650 : 0);
  redesenharFolhas();
  const u = outros[outros.length - 1];
  if (u) {
    const mais = outros.length > 1 ? ` (+${outros.length - 1})` : '', c = u.tipo === 'stage' && u.cage && u.cage.side ? u.cage : null;
    toast(`${u.msg}${u.detalhe && u.tipo !== 'stage' ? ' · ' + u.detalhe : ''} · ${quem(u)}${mais}`, c ? 'Ver' : u.tipo === 'chegada' || u.tipo === 'saida' ? 'Expedição' : '',
      c ? () => { fecharJanelas(); abrirGaiola(S.cages.find(x => x.id === c.id) || c); } : () => { fecharJanelas(); abrirExped(); });
  }
}
function prgHTML(R) {
  if (!(R.cam.length || R.exp)) return '';
  return `<p class="prg"><b>${R.exp}</b> ${R.exp === 1 ? 'chegou' : 'chegaram'} ${naVaga(R)} · <b>${R.cam.length}</b> a caminho${daVaga(R)} · <b>${R.N}</b> no stage</p>`;
}
