// Painel · Conectar: o QR que liga coletores e celulares (o link do coletor já leva a chave do aparelho),
// o QR obrigatório da gaiola (ligar quando todas tiverem o QR colado), começar novo dia e trocar a chave.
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
    <ol><li>Coletor Zebra ou Honeywell: abra o navegador, toque na barra de endereço e bipe este QR.</li><li>Celular: aponte a câmera para o QR.</li><li>Não precisa instalar nada nem fazer login. Salve nos favoritos para abrir direto.</li></ol>
    ${url ? `<div class="qrg${QR_OBRIG ? ' on' : ''}"><i></i><div><b>QR da gaiola obrigatório: ${QR_OBRIG ? 'ligado' : 'desligado'}</b><small>${QR_OBRIG ? 'O coletor só aceita o QR colado na gaiola. A placa da rota dá tela vermelha.'
      : 'O coletor aceita o QR da gaiola e também a placa da rota. Ligue quando todas as gaiolas tiverem o QR.'}</small></div><button type="button" data-qr="pedir">${QR_OBRIG ? 'Desligar' : 'Ligar'}</button></div>` : ''}
    <div class="ft">${rodapeConectar()}</div>`;
}
function rodapeConectar() {
  if (conPasso === 'dia') return `<span>Guardar o dia ${fmtDia(S.dia)} na planilha e limpar o mapa?</span><button type="button" class="r" data-dia="sim">Sim, novo dia</button><button type="button" data-dia="nao">Cancelar</button>`;
  if (conPasso === 'qr') return QR_OBRIG ? '<span>Desligar o QR obrigatório? Os coletores voltam a aceitar a placa da rota.</span><button type="button" class="r" data-qr="sim">Sim, desligar</button><button type="button" data-qr="nao">Cancelar</button>'
    : '<span>Ligar o QR obrigatório? A placa da rota passa a dar tela vermelha nos coletores.</span><button type="button" class="r" data-qr="sim">Sim, ligar</button><button type="button" data-qr="nao">Cancelar</button>';
  if (conPasso === 'chave') return '<span>Trocar a chave desconecta todos os aparelhos. Eles voltam pelo QR novo (outro painel: pelo link novo da aba Painel da planilha).</span><button type="button" class="r" data-chave="sim">Sim, trocar</button><button type="button" data-chave="nao">Cancelar</button>';
  return `<span>Dia ${fmtDia(S.dia)} · ${DEVS} ${DEVS === 1 ? 'aparelho conectado' : 'aparelhos conectados'}</span><button type="button" data-dia="pedir">Começar novo dia</button><button type="button" data-chave="pedir">Trocar chave</button>`;
}
$('#con').addEventListener('click', async e => {
  if (e.target === $('#con') || e.target.closest('[data-close]')) { $('#con').hidden = true; return; }
  const q = e.target.closest('[data-qr]');
  if (q) {
    if (q.dataset.qr !== 'sim') { conPasso = q.dataset.qr === 'pedir' ? 'qr' : ''; desenharConectar(); return; }
    q.disabled = true;
    const r = await api('config', {qr: !QR_OBRIG});
    if (!r || r.status !== 'ok') { conPasso = ''; desenharConectar(); if (r) toast(r.msg, '', null, true); else avisarFalha(); return; }
    QR_OBRIG = !!r.qr; conPasso = ''; desenharConectar(); toast(r.msg);
    return;
  }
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
