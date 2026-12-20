// Painel · Conectar: o QR que liga coletores e celulares (o link do coletor já leva a chave do aparelho),
// começar novo dia e trocar a chave (desconecta todos os aparelhos antigos).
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
function abrirConectar() { conPasso = ''; desenharConectar(); $('#con').hidden = false; setTimeout(() => { const x = $('#con [data-close]'); if (x) x.focus(); }, 40); }
function desenharConectar() {
  const pb = problemaConectar(), url = pb ? '' : linkColetor();
  $('#conB').innerHTML = `<div class="hd"><span class="plate">Conectar</span><h2 id="conT">Coletores e celulares</h2><button type="button" class="xb" data-close aria-label="Fechar">×</button></div>
    ${url ? `<div class="qc">${qrSVG(url)}<b>Coletor e celular</b><small>o mesmo link para todos</small><code>${esc(url)}</code></div>` : `<p class="pb">${esc(pb)}</p>`}
    <ol><li>Coletor: abra o Chrome e bipe este QR na barra de endereço.</li><li>Celular: aponte a câmera para o QR.</li></ol>
    <div class="aps" id="conAps"></div>
    <div class="ft">${rodapeConectar()}</div>`;
  desenharAparelhos();
}
// Os aparelhos conectados agora (o script manda a lista a cada consulta): nome, coletor ou celular e o modo. No máximo 10.
const ICO_COLETOR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 4h7l3 4.5V21H8z"/><path d="M11 12h4M11 15.5h4" stroke-linecap="round"/><path d="M10 4V2h5v2"/></svg>';
const ICO_CELULAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6.5" y="2" width="11" height="20" rx="2.5"/><path d="M10.5 18.5h3" stroke-linecap="round"/></svg>';
const MODO_TXT = {stage: 'Stage', saida: 'Saída', chegada: 'Chegada'};
function desenharAparelhos() {
  const b = $('#conAps'); if (!b) return;
  const n = APS.length, item = a => `<li><span class="apic">${a.ti === 'celular' ? ICO_CELULAR : ICO_COLETOR}</span><b>${esc(a.n || (a.ti === 'celular' ? 'Celular' : 'Coletor'))}</b><span>${a.ti === 'celular' ? 'celular' : 'coletor'}${MODO_TXT[a.m] ? ' · ' + MODO_TXT[a.m] : ''}</span></li>`;
  b.innerHTML = `<h3>Aparelhos conectados <b>${n || DEVS} de ${MAX_APARELHOS}</b></h3>${n ? `<ul>${APS.map(item).join('')}</ul>`
    : DEVS ? `<p class="none">${DEVS} ${DEVS === 1 ? 'aparelho conectado' : 'aparelhos conectados'}. Para ver a lista, atualize o script da planilha.</p>`
    : '<p class="none">Nenhum aparelho conectado agora. Bipe o QR acima no coletor ou aponte a câmera do celular.</p>'}${(n || DEVS) >= MAX_APARELHOS
    ? `<p class="cheio">Limite de ${MAX_APARELHOS} aparelhos. Um aparelho novo entra sozinho quando outro sair (coletor fechado ou 90 s parado).</p>` : ''}`;
}
function rodapeConectar() {
  if (conPasso === 'dia') return `<span>Guardar o dia ${fmtDia(S.dia)} na planilha e limpar o mapa?</span><button type="button" class="r" data-dia="sim">Sim, novo dia</button><button type="button" data-dia="nao">Cancelar</button>`;
  if (conPasso === 'chave') return '<span>Trocar a chave desconecta todos os aparelhos. Eles voltam pelo QR novo (outro painel: pelo link novo da aba Painel da planilha).</span><button type="button" class="r" data-chave="sim">Sim, trocar</button><button type="button" data-chave="nao">Cancelar</button>';
  return `<span>Dia ${fmtDia(S.dia)} · ${DEVS} ${DEVS === 1 ? 'aparelho conectado' : 'aparelhos conectados'}</span><button type="button" data-dia="pedir">Começar novo dia</button><button type="button" data-chave="pedir">Trocar chave</button>`;
}
$('#con').addEventListener('click', async e => {
  if (e.target === $('#con') || e.target.closest('[data-close]')) { $('#con').hidden = true; return; }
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
