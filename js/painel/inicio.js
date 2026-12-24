// Painel · abertura: avisos (toast), teclado, tamanho da tela e a carga da planta em qualidade cheia (planta/*.webp).
'use strict';
let tt = 0, tfn = null;
function toast(m, act = '', fn = null, err = false) {
  const t = $('#toast'), b = $('#tact'); $('#tmsg').textContent = m; t.classList.toggle('err', !!err);
  b.hidden = !act; b.textContent = act; tfn = fn; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('on'); tfn = null; }, act ? 6500 : 3800);
}
$('#tact').onclick = () => { const f = tfn; tfn = null; $('#toast').classList.remove('on'); if (f) f(); };
/** Esc fecha o que estiver por cima; sem nada aberto, volta um lugar no mapa. O Esc de dentro do 4D também chega aqui (mapa4d.js). */
function escapar() {
  if (document.body.classList.contains('m4d-filme')) { MAPA4D.sair(); return; }      // no modo standby, a tecla só acorda
  if (!$('#alerta').hidden) fecharAlerta(); else if (!$('#con').hidden) $('#con').hidden = true; else if (!$('#cheg').hidden) fecharChegada(); else if (!$('#vagas').hidden) $('#vagas').hidden = true; else if (!$('#exped').hidden) { if (menuOrd) { menuOrd = false; drawExped(); } else $('#exped').hidden = true; } else if (!$('#stg').hidden) closeStage(); else if (!$('#cons').hidden) $('#cons').hidden = true;
  else if (!$('#tudo').hidden) closeTudo(); else if (!vst.hidden) abrirVistas(false); else if (maisDe) abrirMais(false); else if (document.activeElement !== q && st.v !== 'home') back();
}
addEventListener('keydown', e => { if (e.key === 'Escape') escapar(); });
let rz = 0, booted = false, eraEstreita = estreita();
new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => {
  layout(); if (estreita() !== eraEstreita) { eraEstreita = !eraEstreita; if (booted) render(); }      // girou o tablet: a ficha do lado aparece ou dá lugar ao mapa
  if (booted && !MAPA4D.naTela()) camera();
}); }).observe(map);
async function fetchAll(urls, onp) {
  const got = urls.map(() => 0), tot = urls.map(() => 0);
  return Promise.all(urls.map(async (u, i) => {
    try { const res = await fetch(u); if (!res.ok || !res.body) throw 0; tot[i] = +res.headers.get('content-length') || 0; const rd = res.body.getReader(), parts = [];
      for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got[i] += value.length; onp(got.reduce((a, b) => a + b, 0), tot.every(Boolean) ? tot.reduce((a, b) => a + b, 0) : 0); }
      return URL.createObjectURL(new Blob(parts, {type: 'image/webp'})); } catch (e) { return new URL(u, location.href).href; }   // o navegador busca sozinho
  }));
}
// A planta (a base) e as figuras das gaiolas, cada uma baixada uma vez só. Com o mapa 4D elas são a reserva: a planta vem por trás, com o
// galpão já aberto, e as figuras (2 MB) só se ela precisar entrar.
let planta = null, figuras = null;
const DE_NOVO = 5000;                                         // a rede falhou bem na hora de baixar uma delas: tenta de novo até ela chegar
/** aoAndar: a barra da tela de carregamento; depois: o que já pode começar a baixar quando ela chegar. */
const carregarPlanta = (aoAndar = () => {}, depois = () => {}) => planta || (planta = fetchAll(['planta/base.webp?v=213a8528'], aoAndar).then(async ([b]) => {
  depois(); const img = $('#base'); img.src = b; try { await img.decode(); } catch (_) { if (!img.naturalWidth) setTimeout(() => { planta = null; carregarPlanta(); }, DE_NOVO); }
}));
function carregarFiguras() {
  const atlas = 'planta/gaiolas.webp?v=74240a74';
  return figuras || (figuras = Promise.race([fetchAll([atlas], () => {}),
    new Promise(ok => setTimeout(() => ok([new URL(atlas, location.href).href]), 20000))])   // rede travada: o navegador busca sozinho
    .then(async ([a]) => {
      cg.style.setProperty('--atlas', `url("${a}")`);
      const pre = new Image(); pre.src = a; try { await pre.decode(); } catch (_) { if (!pre.naturalWidth) setTimeout(() => { figuras = null; carregarFiguras(); }, DE_NOVO); }
    }));
}
/** O mapa 4D saiu: a planta entra no lugar dele, onde o gestor está. */
async function usarPlanta() {
  layout(); render(); camera(); carregarPlanta();
  await carregarFiguras(); if (!MAPA4D.naTela()) { figurasProntas = true; syncSprites('anim'); }
}
// Abre o mapa assim que a planta (a base) chega. A planilha e as figuras das gaiolas chegam por trás: a consulta ao vivo
// começa assim que a planilha responde (um bip feito enquanto as figuras carregam já entra no mapa) e as gaiolas caem
// no mapa quando as figuras chegarem. Ninguém fica olhando a tela de carregamento. Com o mapa 4D, o painel abre na hora e quem mostra a
// carga é o galpão.
async function boot() {
  const pedido = api('estado', {});                     // a planilha responde enquanto a planta carrega
  aplicarEstado({cages: [], seq: -1, dia: ''});           // o mapa abre vazio até a planilha responder
  buildSprites(); drawLines(); layout();
  const P = $('#bootp'), T = $('#boott'), em4D = MAPA4D.abrir();
  if (!em4D) {
    await carregarPlanta((g2, t) => { const k = Math.min(.99, t ? g2 / t : g2 / 6e5); P.style.width = (3 + k * 97).toFixed(1) + '%'; T.textContent = `Carregando a planta… ${Math.round(k * 100)}%`; }, carregarFiguras);
    P.style.width = '100%'; T.textContent = 'Pronto';
  }
  const h = location.hash.slice(1);
  st = fromHash(h) || {v: 'home'}; if (st.v === 'xpt') st.intro = true;
  layout(); abertura = performance.now();
  $('#boot').classList.add('off'); document.body.classList.add('ready'); booted = true;
  setTimeout(() => { $('#boot').hidden = true; }, 600);         // depois de sumir, sai da página (a barrinha listrada para de rodar)
  render(); if (!em4D) abrirMapa();
  const est = await pedido;
  if (est && Array.isArray(est.cages) && est.seq >= S.seq) { aplicarEstado(est); render(); }   // o painel não gravou nada mais novo nesse meio tempo
  if (h === 'ver-tudo') openTudo();
  iniciarAoVivo(est);
  if (em4D) return;
  await carregarFiguras();
  figurasProntas = true; syncSprites(RM ? '' : 'intro');
}
boot();
