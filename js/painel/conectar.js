// Painel · Conectar: o QR que liga coletores e celulares (o link do coletor já leva a chave do aparelho), os coletores
// conectados (o que cada um faz, renomear e desconectar), começar novo dia e trocar a chave (desconecta todos os aparelhos antigos).
'use strict';
let conPasso = '';
function linkColetor() { return new URL('coletor/?k=' + encodeURIComponent(API.chave()), location.href).href; }
function qrSVG(txt) {
  const q = qrcode(0, 'M'); q.addData(txt); q.make(); const n = q.getModuleCount(), m = 3; let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" shape-rendering="crispEdges" role="img" aria-label="QR do link do coletor"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#13163A"/></svg>`;
}
// Sem endereço do script ou sem chave válida, o QR não serviria para nada: mostra o que falta.
function problemaConectar() {
  if (!API.configurado()) return API.MSG.config;
  if (!API.chave() || (falha && falha.tipo === 'chave')) return MSG_CHAVE_PAINEL;
  return '';
}
function abrirConectar() { conPasso = ''; $('#con').hidden = false; desenharConectar(); setTimeout(() => { const x = $('#con [data-close]'); if (x) x.focus(); }, 40); }
function desenharConectar() {
  const pb = problemaConectar(), url = pb ? '' : linkColetor();
  $('#conB').innerHTML = `<div class="hd"><span class="plate">Conectar</span><h2 id="conT">Coletores e celulares</h2><button type="button" class="xb" data-close aria-label="Fechar">×</button></div>
    ${url ? `<div class="qc">${qrSVG(url)}<b>Coletor e celular</b><small>o mesmo link para todos</small><code>${esc(url)}</code></div>` : `<p class="pb">${esc(pb)}</p>`}
    <ol><li>Coletor: abra o Chrome e bipe este QR na barra de endereço.</li><li>Celular: aponte a câmera para o QR.</li></ol>
    <button type="button" class="apsb" data-aps aria-expanded="${apsAberto}" aria-controls="conAps">${ICO_COLETOR}<b>Coletores conectados</b><span class="apsn" id="conApsN"></span>${SETA}</button>
    <div class="aps" id="conAps"${apsAberto ? '' : ' hidden'}></div>
    <div class="ft">${rodapeConectar()}</div>`;
  desenharAparelhos();
}
// Coletores conectados: o botão abre a lista, ao vivo (o script manda a cada consulta). Cada aparelho mostra o ID, o nome,
// se é coletor ou celular, o que está fazendo, se está na tela, o último bip, e dá para renomear e desconectar daqui.
const ICO_COLETOR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h7l3 4.5V21H8z"/><path d="M11 12h4M11 15.5h4" stroke-linecap="round"/><path d="M10 4V2h5v2"/></svg>';
const ICO_CELULAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6.5" y="2" width="11" height="20" rx="2.5"/><path d="M10.5 18.5h3" stroke-linecap="round"/></svg>';
const ATIVIDADE = {
  stage: ['Stage zone', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v10M8 9l4 4 4-4"/><rect x="4" y="15" width="16" height="6" rx="1.5"/></svg>'],
  saida: ['Expedição: saída para a vaga', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M2.5 7h11v9h-11zM13.5 10h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/></svg>'],
  chegada: ['Chegada na vaga', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>']};
const SITUACAO_AP = {online: 'online', fora: 'fora da tela', sinal: 'sem sinal'};
let apsAberto = false, apRen = '', apDesl = '';
const hmDe = t => new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
function desenharAparelhos() {
  const n = $('#conApsN'); if (!n || $('#con').hidden) return;
  const lista = APS.filter(a => a.id);                     // o script antigo (até a versão 3.7) não manda o ID: aí só dá para contar
  const on = lista.filter(a => a.st === 'online').length, fora = lista.length - on;
  n.textContent = lista.length ? `${on} de ${MAX_APARELHOS}${fora ? ` · ${fora} fora` : ''}` : DEVS ? `${DEVS} de ${MAX_APARELHOS}` : 'nenhum';
  const b = $('#conAps'); if (!b || !apsAberto) return;
  if (apRen && document.activeElement && document.activeElement.id === 'apNome') return;   // escrevendo o nome: não redesenha por cima
  const item = a => {
    const at = ATIVIDADE[a.m], nome = esc(a.n || (a.ti === 'celular' ? 'Celular' : 'Coletor'));
    const acoes = apDesl === a.id ? `<span class="apq">Desconectar ${nome}? A tela dele fecha sozinha.</span><button type="button" class="r" data-desl-sim="${esc(a.id)}">Sim, desconectar</button><button type="button" data-desl-nao>Não</button>`
      : `<button type="button" data-ren="${esc(a.id)}">Renomear</button><button type="button" class="r" data-desl="${esc(a.id)}">Desconectar</button>`;
    const titulo = apRen === a.id ? `<span class="apren"><input id="apNome" value="${nome}" maxlength="30" aria-label="Nome do aparelho"><button type="button" data-ren-ok="${esc(a.id)}">Salvar</button><button type="button" data-ren-x>Cancelar</button></span>`
      : `<b class="apnome">${nome}</b>`;
    return `<li class="ap ${a.st}"><span class="apic">${a.ti === 'celular' ? ICO_CELULAR : ICO_COLETOR}</span><div class="apm">
      <div class="apl1">${titulo}<small>ID ${esc(a.id)} · ${a.ti === 'celular' ? 'celular' : 'coletor'}</small><span class="stt">${SITUACAO_AP[a.st] || a.st}</span></div>
      <div class="apl2">${at ? `<span class="atv">${at[1]}${at[0]}</span>` : '<span class="atv">Abrindo o coletor</span>'}${a.u ? `<span class="ult">último: ${esc(a.u.msg)} · ${ha(a.u.t)}</span>` : ''}</div>${faltamDe(a)}
      <div class="apl3">${a.b} ${a.b === 1 ? 'bip' : 'bips'} · conectado desde ${hmDe(a.c)}${a.f ? ` · <b class="fila">${a.f} na fila</b>` : ''}</div>
      <div class="apa">${acoes}</div></div></li>`;
  };
  const h = lista.length ? `<ul>${lista.map(item).join('')}</ul>${on >= MAX_APARELHOS ? `<p class="cheio">Limite de ${MAX_APARELHOS} aparelhos online. Um aparelho novo entra sozinho quando outro sair.</p>` : ''}`
    : DEVS ? `<p class="none">${DEVS} ${DEVS === 1 ? 'aparelho conectado' : 'aparelhos conectados'}. Para ver a lista, atualize o script da planilha.</p>`
    : '<p class="none">Nenhum coletor conectado agora. Bipe o QR acima no coletor ou aponte a câmera do celular.</p>';
  if (b.feito !== h) { b.innerHTML = h; b.feito = h; }      // só redesenha o que mudou: um botão não troca debaixo do dedo
}
// Na Saída: quantas gaiolas da letra ainda estão na rua de onde saiu a última gaiola que ele expediu (o mesmo pé do cartão do coletor).
function faltamDe(a) {
  const s = a.m === 'saida' && a.sa && S && a.sa.dia === S.dia ? saidaDe(a.sa) : null;
  if (!s) return '';
  const n = faltamNaRua(S.cages, s);
  return `<div class="apf${n ? '' : ' zero'}">${esc(faltamTexto(n, s))}</div>`;
}
async function aparelhoAcao(acao, alvo, extra) {
  const r = await api(acao, Object.assign({alvo}, extra || {}));
  if (r && Array.isArray(r.aps)) APS = r.aps;
  apRen = ''; apDesl = ''; desenharAparelhos();
  if (!r) { avisarFalha(); return null; }
  if (r.status !== 'ok') toast(r.msg, '', null, true);
  return r;
}
function rodapeConectar() {
  if (conPasso === 'dia') return `<span>Guardar o dia ${fmtDia(S.dia)} na planilha e limpar o mapa?</span><button type="button" class="r" data-dia="sim">Sim, novo dia</button><button type="button" data-dia="nao">Cancelar</button>`;
  if (conPasso === 'chave') return '<span>Trocar a chave desconecta todos os aparelhos. Eles voltam pelo QR novo (outro painel: pelo link novo da aba Painel da planilha).</span><button type="button" class="r" data-chave="sim">Sim, trocar</button><button type="button" data-chave="nao">Cancelar</button>';
  return `<span>Dia ${fmtDia(S.dia)} · ${DEVS} ${DEVS === 1 ? 'aparelho conectado' : 'aparelhos conectados'}</span><button type="button" data-dia="pedir">Começar novo dia</button><button type="button" data-chave="pedir">Trocar chave</button>`;
}
$('#con').addEventListener('click', async e => {
  if (e.target === $('#con') || e.target.closest('[data-close]')) { $('#con').hidden = true; return; }
  if (e.target.closest('[data-aps]')) { apsAberto = !apsAberto; apRen = ''; apDesl = ''; $('#conAps').hidden = !apsAberto; $('[data-aps]').setAttribute('aria-expanded', apsAberto); desenharAparelhos(); return; }
  const rn = e.target.closest('[data-ren]'); if (rn) { apRen = rn.dataset.ren; apDesl = ''; desenharAparelhos(); const i = $('#apNome'); if (i) { i.focus(); i.select(); } return; }
  if (e.target.closest('[data-ren-x]')) { apRen = ''; desenharAparelhos(); return; }
  const ok = e.target.closest('[data-ren-ok]'); if (ok) { renomearAparelho(ok.dataset.renOk); return; }
  const dl = e.target.closest('[data-desl]'); if (dl) { apDesl = dl.dataset.desl; apRen = ''; desenharAparelhos(); return; }
  if (e.target.closest('[data-desl-nao]')) { apDesl = ''; desenharAparelhos(); return; }
  const ds = e.target.closest('[data-desl-sim]');
  if (ds) { const a = APS.find(x => x.id === ds.dataset.deslSim), r = await aparelhoAcao('desligar', ds.dataset.deslSim); if (r && r.status === 'ok') toast(`${a && a.n ? a.n : 'Aparelho'} desconectado: a tela dele fecha sozinha.`); return; }
  const k = e.target.closest('[data-chave]');
  if (k) {
    if (k.dataset.chave !== 'sim') { conPasso = k.dataset.chave === 'pedir' ? 'chave' : ''; desenharConectar(); return; }
    k.disabled = true;
    const r = await api('trocarChave', {});
    if (!r || r.status !== 'ok' || !r.chave) { $('#con').hidden = true; if (r) toast(r.msg, '', null, true); else avisarFalha(); return; }
    API.definirChave(r.chave); conPasso = ''; desenharConectar();
    toast('Chave trocada. Conecte os aparelhos de novo pelo QR.');
    return;
  }
  const b = e.target.closest('[data-dia]'); if (!b) return;
  if (b.dataset.dia !== 'sim') { conPasso = b.dataset.dia === 'pedir' ? 'dia' : ''; desenharConectar(); return; }
  b.disabled = true;
  const r = await api('novoDia', {}); $('#con').hidden = true;
  if (!r || r.status !== 'ok') { if (r) toast(r.msg, '', null, true); else avisarFalha(); return; }
  aplicarEstado(r.estado); st = {v: 'home'}; render(); syncHash(); requestAnimationFrame(camera); syncSprites('anim'); toast('Novo dia: mapa limpo');
});
$('#bLive').onclick = abrirConectar;
$('#bScan').onclick = abrirConectar;
async function renomearAparelho(id) {
  const i = $('#apNome'), nome = i ? i.value.replace(/\s+/g, ' ').trim() : '', a = APS.find(x => x.id === id);
  if (!nome) { if (i) i.focus(); return; }
  if (a && a.n === nome) { apRen = ''; desenharAparelhos(); return; }   // o mesmo nome: só fecha
  const r = await aparelhoAcao('renomear', id, {nome});
  if (r && r.status === 'ok') toast(`Renomeado: ${nome}. O aparelho também passa a se chamar assim.`);
}
$('#con').addEventListener('keydown', e => {                 // no nome: Enter salva, Esc cancela (sem fechar a janela)
  if (e.target.id !== 'apNome') return;
  if (e.key === 'Enter') { e.preventDefault(); renomearAparelho(apRen); }
  if (e.key === 'Escape') { e.stopPropagation(); apRen = ''; desenharAparelhos(); }
});
