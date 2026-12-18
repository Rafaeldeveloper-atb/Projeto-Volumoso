// Coletor · fluxo: os três passos (stage na rua · saída para a vaga · chegada na vaga), as telas de resultado e o histórico.
// O caminho pelo QR colado na gaiola (rota digitada, QR da expedição, vaga, tela vermelha) fica em gaiola.js.
'use strict';

// ---------- histórico (só deste aparelho) ----------
let HIST = ls.get('vol-hist', []).filter(h => Date.now() - h.t < 12 * 3600e3).slice(0, 12);
function histAdd(h) { h.id = h.id || API.novoUid(); h.t = h.t || Date.now(); HIST.unshift(h); HIST = HIST.slice(0, 12); ls.set('vol-hist', HIST); drawHist(); return h.id; }
function histMark(id, r) { const h = HIST.find(x => x.id === id); if (!h) return; h.st = r.status === 'ok' ? h.kind : 'w'; h.msg = r.msg || h.msg; if (r.evento) h.evento = r.evento; ls.set('vol-hist', HIST); drawHist(); }
const HI_ICON = {stage: ['', ICON.ok], saida: ['o', ICON.out], chegada: ['', ICON.ok], fila: ['f', ICON.wait], w: ['w', ICON.warn]};
function drawHist() {
  const hm = t => new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
  $('#hist').innerHTML = HIST.length ? '<h3>Últimas bipagens</h3>' + HIST.slice(0, 5).map(h => { const [c, i] = HI_ICON[h.st] || HI_ICON.w; return `<button type="button" class="hi" data-h="${h.id}"><span class="d ${c}">${i}</span><b>${esc(h.rot)}</b><span>${esc(h.msg || '')}</span><time>${hm(h.t)}</time></button>`; }).join('') : '';
}
$('#hist').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) abrirDetalhe(HIST.find(h => h.id === b.dataset.h)); });

// ================= os três passos do fluxo =================
const M = {mode: ['stage', 'saida', 'chegada'].includes(ls.get('vol-mode', 'stage')) ? ls.get('vol-mode', 'stage') : 'stage', step: 1, g: null, z: null, view: 'scan', busy: false, res: null};
let lastOk = null, autoT = 0, errT = 0;
const cool = new Map();
const TTL_OK = 3800, TTL_RAPIDO = 2600, TTL_FILA = 3000;
const coolKey = (src, raw, step) => `${src === 'camera' ? 'c' : 'k'}|${M.mode}|${step}|${raw}`;
function emCool(src, raw) { const k = coolKey(src, raw, M.view === 'ok' ? 1 : M.step), n = Date.now(); if ((cool.get(k) || 0) > n) return true; cool.set(k, n + (src === 'camera' ? 2500 : 700)); return false; }
function suprimir(raw, ms, step) { cool.set(coolKey('camera', raw, step), Date.now() + ms); }
function setMode(m) {
  M.mode = m; ls.set('vol-mode', m); reset();
  for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-pressed', b.dataset.mode === m);
  if (m !== 'stage') atualizar(true);
  drawLista(); agendar();
}
document.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== M.mode) setMode(b.dataset.mode); });
function reset() { clearTimeout(autoT); $('#rota').hidden = true; M.step = 1; M.g = null; M.z = null; M.view = 'scan'; M.res = null; M.busy = false; M.uid = null; render(); }
function drawSteps() {
  const qr = qrObrigatorio() || !!(M.g && M.g.gaiola);
  if (M.mode === 'chegada' || (M.mode === 'saida' && !(M.g && M.g.gaiola && M.step === 2))) {
    $('#steps').innerHTML = `<li class="one">${M.mode === 'saida' ? (qr ? 'Expedidor: bipe o QR da gaiola e depois o QR da expedição. Ela sai da lista na hora.' : 'Expedidor: bipe a gaiola quando ela sair para a vaga. Ela sai da lista na hora.')
      : qr ? 'Na vaga: bipe o QR da gaiola que chegou e toque na vaga. Ela sai do painel e da expedição.' : 'Na vaga: bipe a gaiola que chegou. O sistema dá a baixa e mostra o que falta da rota.'}</li>`;
    return;
  }
  const L = M.mode === 'saida' ? ['Gaiola', 'Expedição'] : qr ? ['Gaiola', 'Rota', 'Rua'] : ['Gaiola', 'Rua'], done = M.view === 'ok';
  const cur = M.mode === 'saida' || !qr ? M.step : M.step === 2 ? 3 : M.g && M.g.gaiola ? 2 : 1;
  $('#steps').innerHTML = L.map((t, i) => { const k = i + 1, okk = done || cur > k; return `${i ? `<b class="${okk || cur >= k ? 'ok' : ''}"><u></u></b>` : ''}<li class="${okk ? 'ok' : cur === k ? 'on' : ''}"><i>${okk ? '✓' : k}</i>${t}</li>`; }).join('');
}
const gchip = (rot, titulo, sub) => `<div class="gchip"><span class="tag${rot.length > 5 ? ' lg' : ''}">${esc(rot)}</span><div><b>${esc(titulo)}</b>${esc(sub)}</div><button type="button" data-act="trocar">Trocar</button></div>`;
const scanning = () => M.view === 'scan' && !M.busy && (M.step === 1 || M.step === 2);
function render() {
  drawSteps();
  const view = $('#view'), body = $('#body'), art = $('#art');
  view.hidden = M.view !== 'scan';
  body.className = M.view === 'scan' ? 'body' : 'body flat';
  if (M.view === 'scan') {
    const exp = M.step === 2 && M.mode === 'saida', kind = M.step === 2 ? (exp ? 'expedicao' : 'rua') : 'gaiola';
    if (art.dataset.k !== kind) { art.dataset.k = kind; art.innerHTML = ART[kind](); art.classList.remove('swap'); void art.offsetWidth; art.classList.add('swap'); }
    view.classList.toggle('cam', MODO === 'camera' && !!stream);
    $('#trig').hidden = MODO !== 'leitor';
    $('#vtag').innerHTML = `<span>${exp ? 'QR da expedição' : M.step === 2 ? 'QR da rua' : qrObrigatorio() ? 'QR da gaiola' : 'Etiqueta da gaiola'}</span>`;
    let h = '';
    if (M.step === 1) h += `<h1 class="ttl">${M.mode === 'stage' ? 'Bipe o QR da <em>gaiola</em>' : M.mode === 'saida' ? 'Bipe a gaiola que vai para a <em>vaga</em>' : 'Bipe a gaiola que <em>chegou</em>'}</h1>`;
    else if (exp) {
      const G = M.g, gi = G.gaiola.info;
      h += `<h1 class="ttl">Agora, bipe o QR da <em>expedição</em></h1>`;
      h += gchip(G.rot, `Gaiola ${G.gaiola.codigo}`, gi && gi.cage ? `de ${gi.onde}` : online === false ? 'Sem conexão: a planilha confere depois' : 'Conferindo…');
    }
    else {
      const info = M.g.info, G = M.g;
      h += `<h1 class="ttl">Agora, bipe o QR da <em>rua</em></h1>`;
      let sub = 'Rota nova';
      if (info && info.gaiolas && info.gaiolas.length) sub = `Já tem gaiola na ${info.gaiolas[0].onde}`;
      else if (info && info.letra_em) sub = `${info.letra} está na ${info.letra_em.onde}`;
      else if (!info) sub = online === false ? 'Sem conexão: a planilha confere depois' : 'Conferindo…';
      h += gchip(G.rot, G.gaiola ? `Gaiola ${G.gaiola.codigo}` : 'Gaiola bipada', sub);
    }
    const modos = [['leitor', 'Leitor', ICON.gun], ['camera', 'Câmera', ICON.cam], ['foto', 'Foto', ICON.pic]].filter(m => m[0] !== 'camera' || PODE_CAM);
    h += `<div class="tools">${modos.map(m => `<button type="button" data-modo="${m[0]}" aria-pressed="${MODO === m[0]}">${m[2]}${m[1]}</button>`).join('')}<button type="button" data-act="digitar">${ICON.kb}Digitar</button></div>`;
    if (MODO === 'foto') h += `<button type="button" class="big y" data-act="foto">${ICON.pic}Fotografar o QR</button>`;
    body.innerHTML = h;
  }
  else if (M.view === 'busy') body.innerHTML = `<div class="res"><div class="ic q">${ICON.wait}</div><div class="dest">Conferindo na planilha…</div></div>`;
  else if (M.view === 'ok') body.innerHTML = viewOk(M.res);
  else if (M.view === 'ask') body.innerHTML = viewAsk(M.res);
  else if (M.view === 'escolher') body.innerHTML = viewEscolher(M.res);
  else if (M.view === 'bloq') body.innerHTML = viewBloq(M.res);
  else if (M.view === 'chegou') body.innerHTML = viewChegou();
  else if (M.view === 'corredor') body.innerHTML = viewCorredor();
  else if (M.view === 'vaga') body.innerHTML = viewVaga();
  camSync();
  focusWedge();
}
function erro(msg, troca) {
  beep('bad'); const v = $('#view'); v.classList.remove('bad'); void v.offsetWidth; v.classList.add('bad');
  const old = document.querySelector('.err'); if (old) old.remove();
  const e = document.createElement('div'); e.className = 'err'; e.setAttribute('role', 'alert');
  const usar = troca && (gaiolaDe(troca) ? gaiolaDe(troca).codigo : rotulo(lerEtiqueta(troca)));
  e.innerHTML = `${ICON.x}<span>${esc(msg)}</span>${troca ? `<button type="button" data-troca="${esc(troca)}">Usar ${esc(usar)}</button>` : ''}`;
  $('#card').append(e); clearTimeout(errT); errT = setTimeout(() => e.remove(), 4200);
}
function ok() { beep('ok'); const v = $('#view'); v.classList.remove('flash'); void v.offsetWidth; v.classList.add('flash'); const old = document.querySelector('.err'); if (old) old.remove(); }

function aoBipar(raw, src) {
  raw = String(raw || '').replace(/[\r\n\t]+/g, '').trim(); if (!raw) return;
  if (!$('#rota').hidden) return;                         // digitando a rota: o bip vai para o campo da rota
  if (emCool(src, raw)) return;
  if (conectarPeloQR(raw)) return;
  if (src === 'leitor-rapido' && MODO !== 'leitor') { MODO = 'leitor'; ls.set('vol-modo', MODO); toast('Leitor do coletor detectado'); }
  if (M.view === 'ok' || M.view === 'bloq') { clearTimeout(autoT); M.step = 1; M.g = null; M.view = 'scan'; }
  if (!scanning()) return;
  if (M.step === 1) return aoGaiola(raw, src);
  if (M.mode === 'saida') return aoExpedicao(raw, src);
  aoZona(raw, src);
}
/** O QR "Conectar coletor" do painel bipado aqui dentro: guarda a chave nova e manda o que estava na fila. */
function conectarPeloQR(raw) {
  const k = API.chaveDoTexto(raw);
  if (!k || raw.indexOf('/coletor') < 0) return false;
  API.definirChave(k); ok(); toast('Coletor conectado.');
  atualizar(true); filaEnviar();
  return true;
}
async function aoGaiola(raw, src) {
  const gq = gaiolaDe(raw);
  if (gq) return aoQRGaiola(gq, raw);
  if (expedicaoDe(raw) || qrObrigatorio()) { if (src === 'camera') suprimir(raw, 8000, 1); const [t, x] = qrErrado(raw, src); return telaVermelha(t, x); }
  const z = zonaDe(raw);
  if (z) return erro(z.tipo === 'tv' ? 'Esse QR é da área de TVs. Bipe a etiqueta da gaiola.' : `Isso é o QR da ${z.label}. Bipe a etiqueta da gaiola.`);
  const rs = lerEtiqueta(raw); if (!rs.length) return erro('Não li a etiqueta. Bipe de novo.');
  if (M.mode === 'stage' && lastOk && lastOk.raw === raw && Date.now() - lastOk.t < 8000 && !M.dupOk) {
    M.res = {status: 'confirmar', motivo: 'dup', msg: `Mesma etiqueta de agora há pouco (${rotulo(rs)}). É outra gaiola?`, sim: 'Sim, outra gaiola', nao: 'Não, bipei de novo', raw};
    M.view = 'ask'; beep('tap'); return render();
  }
  M.dupOk = false;
  M.g = {raw, rs, rot: rotulo(rs), info: null};
  if (M.mode === 'saida') { ok(); return enviar('saida', {}); }
  if (M.mode === 'chegada') { ok(); return enviar('chegada', {}); }
  M.step = 2; ok(); render();
  try {
    const info = await api('rota', {raw});
    if (!M.g || M.g.raw !== raw) return;
    M.g.info = info; if (M.view === 'scan') render();
  } catch (_) { if (M.view === 'scan') render(); }
}
function aoZona(raw, src) {
  if (M.g && (raw === M.g.raw || (M.g.gaiola && raw === M.g.gaiola.raw))) { if (src !== 'camera') erro('Essa gaiola já foi bipada. Agora bipe o QR da rua.'); return; }
  if (expedicaoDe(raw)) return erro('Esse é o QR da expedição. No stage, bipe o QR da rua.');
  const z = zonaDe(raw);
  if (!z) { if (src === 'camera') suprimir(raw, 8000, 2); const rs = lerEtiqueta(raw); return erro('Isso não é QR de rua. Bipe o QR da rua.', rs.length ? raw : null); }
  if (z.tipo === 'tv') return erro('Esse QR é da área de TVs. Aqui é o volumoso: bipe o QR da rua.');
  M.z = {raw, z}; ok();
  enviar('stage', {});
}
// uma porta só para os três passos: stage, saida e chegada
async function enviar(acao, extra) {
  const body = Object.assign({raw: M.g.raw, uid: M.uid || (M.uid = API.novoUid()), comEstado: acao !== 'stage'}, acao === 'stage' ? {zona: M.z.raw} : {},
    M.g.gaiola ? {gaiola: M.g.gaiola.raw} : {}, extra);
  const qrBruto = M.g.gaiola ? M.g.gaiola.raw : M.g.raw;
  M.view = 'busy'; M.busy = true; render();
  let r;
  try { r = await api(acao, body, 2); }
  catch (e) {
    const dest = acao === 'stage' ? `→ ${M.z.z.label}` : acao === 'saida' ? 'saída · na fila' : 'chegada · na fila';
    const hid = histAdd({kind: acao, st: 'fila', rot: M.g.rot, msg: dest + (acao === 'stage' ? ' · na fila' : ''), raw: qrBruto, zona: M.z && M.z.raw});
    FILA.push({acao, body: Object.assign({dev: DEV, nome: NOME, origem: 'coletor'}, body), hid}); ls.set('vol-fila', FILA); setNet(false);
    const motivo = e && (e.tipo === 'chave' || e.tipo === 'config') ? e.message : 'Sem conexão: guardado no coletor, envia quando a rede voltar.';
    return mostrarOk({status: 'fila', acao, msg: acao === 'stage' ? `${M.g.rot} → ${M.z.z.label}` : M.g.rot, detalhe: motivo});
  }
  M.busy = false;
  if (r.estado) aplicarEstado(r.estado);
  if (typeof r.qr === 'boolean' && EST) EST.qr = r.qr;
  if (r.status === 'bloqueado' && MOTIVOS_QR.indexOf(r.motivo) >= 0) return telaVermelha(r.msg);
  if (r.status === 'ok') {
    if (acao === 'stage') lastOk = {raw: M.g.raw, t: Date.now()};
    const curto = acao === 'stage' ? r.msg.replace(/^.*?→\s*/, '→ ') : acao === 'saida' ? 'a caminho · ' + (r.detalhe || '')
      : (r.cage && r.cage.vg ? `vaga ${r.cage.vg} · ` : '') + (r.msg.split('·')[1] || '').trim() + (r.detalhe ? ' · ' + r.detalhe : '');
    histAdd({kind: acao, st: acao, rot: rotulo(r.cage ? r.cage.r : M.g.rs || [M.g.rot]), msg: curto, evento: r.evento, raw: qrBruto, zona: M.z && M.z.raw});
    M.uid = null; return mostrarOk(Object.assign({acao}, r));
  }
  if (r.status === 'confirmar') { M.res = Object.assign({acao}, r); M.view = 'ask'; beep('tap'); return render(); }
  if (r.status === 'escolher') { M.res = Object.assign({acao}, r); M.view = 'escolher'; beep('tap'); return render(); }
  M.uid = null; M.view = 'scan'; M.step = acao === 'stage' ? 2 : 1; render(); erro(r.msg);
}
function mostrarOk(r) {
  M.res = r; M.view = 'ok'; beep('ok'); render();
  const ttl = r.status === 'fila' ? TTL_FILA : r.acao === 'stage' ? TTL_OK : TTL_RAPIDO;
  clearTimeout(autoT); autoT = setTimeout(() => { if (M.view === 'ok') reset(); }, ttl);
}

// ---------- telas de resultado ----------
function miniRua(c) {
  if (!c || !c.side) return '';
  // a rua como ela é no chão: sombra · placa da rua · 2 fileiras de 9 com as ilhotas e a carretilha no meio · esteira (lado A espelhado)
  const A = c.side === 'A', W = 27, G = 3, P = W + G, BW = 9 * P - G, col = i => (A ? 8 - i : i);
  const ordem = [['som', 46], [0, 8], ['head', 30], [0, 6], ['blk', BW], [0, 6], ['est', 18]];
  let x = 0; const X = {};
  for (const [k, w] of (A ? ordem.slice().reverse() : ordem)) { if (k) X[k] = x; x += w; }
  const cell = (x, y, w, h, hit, fill, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${hit ? '#FFE600' : fill}"${hit ? ' class="hit" stroke="#2D3277" stroke-width="3"' : ''}/>`;
  const T = (x, y, t, sz, fill, extra = '') => `<text x="${x}" y="${y}" fill="${fill}" font-size="${sz}" font-weight="800" font-family="Barlow Condensed,sans-serif" text-anchor="middle" ${extra}>${t}</text>`;
  let s = '';
  for (let k = 0; k < 18; k++) { const i = k % 9; s += cell(X.blk + col(i) * P, k < 9 ? 6 : 82, W, 30, c.area === 'r' && c.pos === k, '#CDD2DE'); }
  for (let i = 0; i < 5; i++) s += cell(X.blk + col(i) * P + 2, 45, W - 4, 28, c.area === 'i' && c.pos === i, '#F2DB63');
  s += `<rect x="${X.blk + (A ? 0 : 5 * P) + 2}" y="55" width="${4 * P - G - 4}" height="8" rx="4" fill="#B3BACB"/>`;
  s += `<rect x="${X.est}" y="2" width="18" height="114" rx="4" fill="#17191E"/>` + T(X.est + 9, 63, 'ESTEIRA', 12, '#FFE600', `transform="rotate(-90 ${X.est + 9} 59)" letter-spacing="1"`);
  s += `<rect x="${X.head}" y="34" width="30" height="50" rx="5" fill="#2D3277"/><rect x="${X.head}" y="78" width="30" height="6" fill="#FFE600"/>` + T(X.head + 15, 47, 'RUA', 10, '#fff') + T(X.head + 15, 72, c.rua, 22, '#fff');
  s += cell(X.som, 6, 46, 106, c.area === 's', '#E3E6EE', 6) + T(X.som + 23, 64, 'SOMBRA', 13, '#17191E');
  return `<div class="mini"><svg viewBox="0 0 ${x} 118" aria-hidden="true">${s}</svg></div>`;
}
function progBar(p) {
  if (!p || !p.total) return '';
  const pc = n => (n / p.total * 100).toFixed(2) + '%';
  return `<div class="prog"><div class="bar"><i class="k" style="width:${pc(p.chegou)}"></i><i class="c" style="width:${pc(p.caminho)}"></i><i class="s" style="width:${pc(p.stage)}"></i></div>
    <div class="leg"><span style="--c:var(--ok)">${p.chegou} chegou</span>${p.caminho ? `<span style="--c:var(--haz)">${p.caminho} a caminho</span>` : ''}${p.stage ? `<span style="--c:#B9BFD0">${p.stage} no stage</span>` : ''}</div></div>`;
}
function viewOk(r) {
  const fila = r.status === 'fila', a = r.acao, c = r.cage;
  if (a === 'chegada' && !fila && c && c.vg) return viewExpedida(r);
  const rot = c ? rotulo(c.r) : M.g ? M.g.rot : '';
  let ic = ICON.ok, cls = '', dest = '', extra = '';
  const det = r.detalhe || '';
  if (a === 'stage') { dest = '→ ' + (r.msg && r.msg.includes('→') ? r.msg.split('→')[1].trim() : ''); extra = fila ? '' : miniRua(c); }
  else if (a === 'saida') { ic = ICON.out; cls = ' out'; dest = 'A caminho da vaga'; extra = fila ? '' : progBar(r.resumo); }
  else { dest = fila ? 'Chegada' : 'Chegou · ' + ((r.msg || '').split('·')[1] || '').trim(); extra = fila ? '' : progBar(r.resumo); }
  if (fila) { ic = ICON.wait; cls = ' q'; }
  const warn = r.semSaida || /não estava/.test(det);
  const ttl = fila ? TTL_FILA : a === 'stage' ? TTL_OK : TTL_RAPIDO;
  return `<div class="res"><div class="ic${cls}">${ic}</div>
    <div class="rt">${esc(rot)}</div><div class="dest">${esc(dest)}</div>
    ${det ? `<div class="det${warn ? ' w' : ''}">${esc(det)}</div>` : ''}${extra}
    <div class="row">${r.evento ? `<button type="button" class="big n" data-act="desfazer">Desfazer</button>` : ''}<button type="button" class="big y" data-act="prox">Próxima gaiola</button></div>
    <div class="next"><i style="--ttl:${ttl}ms"></i></div></div>`;
}
function viewAsk(r) {
  const sim = `<button type="button" class="big ${r.prefer === 'nao' ? 'n' : 'y'}" data-act="sim">${esc(r.sim || 'Sim')}</button>`,
    nao = `<button type="button" class="big ${r.prefer === 'nao' ? 'y' : 'n'}" data-act="nao">${esc(r.nao || 'Cancelar')}</button>`;
  return `<div class="ask"><div class="ic">${ICON.warn}</div><p>${esc(r.msg)}</p>${r.prefer === 'nao' ? nao + sim : sim + nao}</div>`;
}
function viewEscolher(r) {
  return `<div class="ask"><p>${esc(r.msg)}</p><div class="op">${(r.opcoes || []).map(o => `<button type="button" data-escolha="${o.id}"><span>${esc(o.onde)}</span><small>${o.n} ${o.n > 1 ? 'gaiolas' : 'gaiola'}</small></button>`).join('')}</div>
    <button type="button" class="big n" data-act="cancelar">Cancelar</button></div>`;
}
$('#card').addEventListener('click', e => {
  const tr = e.target.closest('[data-troca]'); if (tr) { const raw = tr.dataset.troca; const old = document.querySelector('.err'); if (old) old.remove(); M.step = 1; M.view = 'scan'; return aoGaiola(raw); }
  const md = e.target.closest('[data-modo]'); if (md) { MODO = md.dataset.modo; ls.set('vol-modo', MODO); ls.set('vol-modo-escolhido', true); if (MODO !== 'camera') camStop(); else camFail = false; return render(); }
  const es = e.target.closest('[data-escolha]'); if (es) return enviar('saida', {id: +es.dataset.escolha});
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'trocar' && M.g) suprimir(M.g.gaiola ? M.g.gaiola.raw : M.g.raw, 5000, 1);
  if (act === 'trocar' || act === 'cancelar' || act === 'prox') return reset();
  if (act === 'digitar') return abrirDig();
  if (act === 'foto') return $('#foto').click();
  if (act === 'desfazer') { const ev = M.res && M.res.evento; clearTimeout(autoT); reset(); return desfazer(ev); }
  if (act === 'sim' || act === 'nao') {
    const r = M.res;
    if (r.motivo === 'dup') { if (act === 'sim') { M.dupOk = true; M.view = 'scan'; return aoGaiola(r.raw); } suprimir(r.raw, 8000, 1); return reset(); }
    if (act === 'nao') { if (r.motivo === 'sem-stage' || r.motivo === 'outra-rua' || r.acao !== 'stage') return reset(); M.view = 'scan'; M.step = 2; M.z = null; return render(); }
    return enviar(r.acao || 'stage', {confirmar: true});
  }
});
