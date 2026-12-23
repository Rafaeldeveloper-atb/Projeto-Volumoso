// Coletor · fluxo: os três passos (stage na rua · saída para a vaga · chegada na vaga), a tela do resultado e as últimas bipagens.
// O resultado de cada bip aparece na hora e a próxima gaiola já pode ser bipada: quem grava na planilha, por trás, é a fila.
// O primeiro bip é sempre o QR colado na gaiola; o que vem depois dele (rota, expedição, vaga, tela vermelha) fica em gaiola.js.
'use strict';

// ---------- últimas bipagens (só deste aparelho) ----------
let HIST = ls.get('vol-hist', []).filter(h => Date.now() - h.t < 12 * 3600e3).slice(0, 12).map(h => Object.assign({g: (gaiolaDe(h.raw) || {}).codigo}, h)), linhasNaTela = {};
function histAdd(h) { h.id = API.novoUid(); h.t = Date.now(); HIST.unshift(h); HIST = HIST.slice(0, 12); drawHist(); return h.id; }
function histTirar(id) { HIST = HIST.filter(h => h.id !== id); drawHist(); }
/** A linha do bip depois da resposta da planilha. */
function anotar(x, r) {
  const h = HIST.find(i => i.id === x.hid); if (!h) return;
  h.evento = r.evento; h.volta = x.volta;
  if (h.st === 'fila') { h.st = x.acao; h.msg = curto(x.acao, r); if (r.cage) h.rot = rotulo(r.cage.r); }      // senão já foi desfeita aqui
  drawHist();
}
function anotarFalha(x, msg) { const h = HIST.find(i => i.id === (x.hid || x.alvo)); if (h) { h.st = 'w'; h.msg = msg; drawHist(); } }
/** O que falta chegar da rota: "faltam 4 a caminho", "faltam 3: 1 a caminho · 2 na Rua 3 · Lado B". Com todas na vaga, o texto da planilha. */
function oQueFalta(r) {
  const p = r.resumo, n = p ? p.stage + p.caminho : 0, k = n === 1 ? 'falta' : 'faltam';
  if (!n || !/^falta /.test(r.detalhe)) return r.detalhe || '';
  const partes = (p.caminho ? [`${p.caminho} a caminho`] : []).concat(p.faltam.map(f => `${f.n} na ${f.onde}`));
  return partes.length > 1 ? `${k} ${n}: ${partes.join(' · ')}` : `${k} ${partes[0]}`;
}
/** O resultado numa linha: "→ Rua 3 · Lado B", "a caminho · saiu da Rua 3 · Lado B", "vaga 45 · 1 de 4 · faltam 3 a caminho". */
function curto(acao, r) {
  if (acao === 'stage') return r.msg.replace(/^.*?→\s*/, '→ ');
  if (acao === 'saida') return 'a caminho · ' + (r.detalhe || '');
  return [r.cage && r.cage.vg ? `vaga ${r.cage.vg}` : '', (r.msg.split('·').pop() || '').trim(), oQueFalta(r)].filter(Boolean).join(' · ');
}
const HI_ICON = {stage: ['', ICON.ok], saida: ['o', ICON.out], chegada: ['', ICON.ok], fila: ['f', ICON.wait], w: ['w', ICON.warn]};
function drawHist() {
  ls.set('vol-hist', HIST);
  const hm = t => new Date(t).toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'}), antes = linhasNaTela;
  linhasNaTela = {};
  $('#hist').innerHTML = HIST.length ? '<h3>Últimas bipagens</h3>' + HIST.slice(0, 5).map(h => {
    const x = h.st === 'fila' && FILA.find(i => i.hid === h.id), guardado = !!x && !!x.off, [c, i] = HI_ICON[guardado ? 'fila' : h.st === 'fila' ? h.kind : h.st] || HI_ICON.w;
    linhasNaTela[h.id] = 1;
    return `<button type="button" class="hi${antes[h.id] ? '' : ' novo'}" data-h="${h.id}"><span class="d ${c}">${i}</span><b>${esc(h.rot)}</b><span>${esc(h.msg || '')}${guardado ? ' · na fila' : ''}</span><time>${hm(h.t)}</time></button>`;
  }).join('') : '';
}
$('#hist').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) abrirDetalhe(HIST.find(h => h.id === b.dataset.h)); });

// ================= os três passos do fluxo =================
// view: scan (o visor) · busy (esperando a planilha) · ok (o resultado) · ask (a pergunta do stage) · bloq (tela vermelha) ·
//       opcoes, corredor, vaga e vagaconf (a vaga da chegada; pend: a vaga que espera o "sim")
// g: a gaiola {codigo, raw: o QR, rs: as rotas, rot: o nome delas, t} · z: a rua {raw, z} · res: o que a tela mostra
// esp: o bip que espera a resposta da planilha · espera: o bip que chegou enquanto a gaiola anterior era conferida · troca: a chegada que muda de vaga
const M = {mode: ['stage', 'saida', 'chegada'].indexOf(ls.get('vol-mode', '')) < 0 ? 'stage' : ls.get('vol-mode', ''), step: 1, view: 'scan', g: null, z: null, res: null, esp: null, espera: null, troca: null, corredor: 0, telaT: 0};
/** A tela acabou de mudar: o toque que já vinha era para a tela anterior, não para esta. */
const cedo = () => Date.now() - M.telaT < 300;
const TTL = {stage: 2600, saida: 1800, chegada: 2200, dica: 3600, fila: 2600};      // quanto tempo o resultado fica na tela (o próximo bip não espera)
let autoT = 0, errT = 0, ULT = null;                     // ULT: a última gaiola bipada
let placa = {raw: '', t: 0}, lido = {raw: '', t: 0};     // placa: o QR da rua ou da expedição do último bip · lido: o último QR do leitor
const cool = new Map();                                  // o que a câmera ainda está vendo: passo e QR → até quando não conta
/** O mesmo QR logo em seguida não conta (gatilho apertado duas vezes). Com a câmera, só conta de novo depois de sair da frente dela. */
function repetido(src, raw) {
  const n = Date.now(), k = `${M.mode}|${M.view === 'ok' ? 1 : M.step}|${raw}`, ate = cool.get(k) || 0;
  if (src !== 'camera') { const r = (raw === lido.raw && n - lido.t < 700) || (raw === placa.raw && n - placa.t < 4000); lido = {raw, t: n}; return r; }
  cool.set(k, Math.max(ate, n + (ate > n ? 1500 : 2500)));
  return ate > n || raw === placa.raw;
}
function suprimir(raw, ms, step) { cool.set(`${M.mode}|${step}|${raw}`, Date.now() + ms); }
/** O bip não valeu: a mesma gaiola pode ser bipada de novo na hora, no leitor e na câmera. */
function liberar(x) { if (ULT && ULT.g === x.g) ULT = null; cool.delete(`${x.acao}|1|${x.body.gaiola}`); }
function setMode(m) {
  M.mode = m; ls.set('vol-mode', m); reset();
  for (const b of document.querySelectorAll('.modes button')) b.setAttribute('aria-pressed', b.dataset.mode === m);
  (pollP || Promise.resolve()).then(atualizar); pingT = Date.now();          // o painel vê na hora o que o aparelho passou a fazer
  drawLista(); drawFaltam(); agendar();
}
document.querySelector('.modes').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== M.mode) setMode(b.dataset.mode); });
/** Volta para o primeiro bip, sem desenhar (o próximo bip já desenha a tela dele). */
function comecar() { clearTimeout(autoT); M.step = 1; M.view = 'scan'; M.g = M.z = M.res = M.esp = M.espera = M.troca = null; }
function reset() { $('#rota').hidden = true; comecar(); render(); }

// ---------- a tela ----------
$('#art').innerHTML = Object.keys(ART).map(k => `<div class="fig" data-k="${k}">${ART[k]()}</div>`).join('');
/** As etapas mudam no lugar (a barra enche, o número vira ✓). Na Chegada e no começo da Saída, só uma linha dizendo o que fazer. */
function drawSteps() {
  const s = $('#steps'), linha = M.mode === 'chegada' ? 'A vaga você escolhe só na primeira gaiola da rota.' : M.mode === 'saida' && M.step !== 2 ? 'Bipe o QR da gaiola e depois o QR da expedição.' : '';
  const L = M.mode === 'saida' ? ['Gaiola', 'Expedição'] : ['Gaiola', 'Rota', 'Rua'], k = linha || L.join();
  if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = linha ? `<li class="one">${linha}</li>` : L.map((t, i) => `${i ? '<b><u></u></b>' : ''}<li><i></i>${t}</li>`).join(''); }
  if (linha) return;
  const cur = M.view === 'ok' ? 9 : M.mode === 'saida' ? M.step : M.step === 2 ? 3 : M.g ? 2 : 1;
  s.querySelectorAll('li').forEach((li, i) => { li.className = cur > i + 1 ? 'ok' : cur === i + 1 ? 'on' : ''; li.firstChild.textContent = cur > i + 1 ? '✓' : i + 1; });
  s.querySelectorAll('b').forEach((b, i) => { b.className = cur >= i + 2 ? 'ok' : ''; });
}
const quebra = t => esc(t).replace(/·/g, '·<wbr>');          // gaiola mista (VC1·VJ2·VS3): quebra a linha entre as rotas
const TELAS = {scan: viewScan, busy: () => `<div class="res"><div class="ic q">${ICON.wait}</div><div class="dest">Conferindo na planilha…</div></div>`,
  ok: viewOk, ask: () => viewAsk(M.res), bloq: () => viewBloq(M.res), opcoes: () => viewOpcoes(), corredor: () => viewCorredor(), vaga: () => viewVaga(), vagaconf: () => viewVagaConf()};
function render() {
  const v = M.view, cam = MODO === 'camera' && !!stream;
  drawSteps();
  $('#view').hidden = v !== 'scan' && !(v === 'ok' && cam);              // no resultado a câmera continua lendo: a próxima gaiola não espera
  $('#view').classList.toggle('cam', cam); $('#view').classList.toggle('peq', v === 'ok');
  if (v === 'scan') {
    const k = M.step === 1 ? 'gaiola' : M.mode === 'saida' ? 'expedicao' : 'rua';
    $('#art').querySelectorAll('.fig').forEach(f => { f.className = 'fig' + (f.dataset.k === k ? ' on' : ''); });
    $('#trig').hidden = MODO !== 'leitor';
  }
  $('#vtag').innerHTML = `<span>${v === 'ok' ? 'Próxima gaiola' : M.step === 1 ? 'QR da gaiola' : M.mode === 'saida' ? 'QR da expedição' : 'QR da rua'}</span>`;
  $('#body').className = v === 'scan' ? 'body' : 'body flat';
  $('#body').innerHTML = TELAS[v]();
  M.telaT = Date.now();
  if (v !== 'scan' || M.step === 2) mostrarCartao();
  camSync(); focusWedge();
}
/** O resultado do bip aparece mesmo com a página rolada até as listas. Na volta sozinha para o visor, a página fica onde está. */
function mostrarCartao() { if ($('#card').getBoundingClientRect().top < 0) scrollTo(0, 0); }
/** Atualiza só o que mudou na tela aberta (as partes com data-p): as animações de entrada não recomeçam. */
function remendar(html) {
  const novo = document.createElement('div'); let mudou = false;
  novo.innerHTML = html;
  $('#body').querySelectorAll('[data-p]').forEach(a => {
    const b = novo.querySelector(`[data-p="${a.dataset.p}"]`);
    if (!b) return;
    if (a.className !== b.className) { a.className = b.className; mudou = true; }
    if (!a.querySelector('[data-p]') && a.innerHTML !== b.innerHTML) { a.innerHTML = b.innerHTML; mudou = true; }
  });
  return mudou;
}
function viewScan() {
  const G = M.g, modos = [['leitor', 'Leitor', ICON.gun], ['camera', 'Câmera', ICON.cam], ['foto', 'Foto', ICON.pic]].filter(m => m[0] !== 'camera' || PODE_CAM);
  let h = M.step === 2 ? `<h1 class="ttl">Agora, bipe o QR da <em>${M.mode === 'saida' ? 'expedição' : 'rua'}</em></h1>`
    : `<h1 class="ttl">${M.mode === 'stage' ? 'Bipe o QR da <em>gaiola</em>' : M.mode === 'saida' ? 'Bipe a gaiola que vai para a <em>vaga</em>' : 'Bipe a gaiola que <em>chegou</em>'}</h1>`;
  if (M.step === 2) h += `<div class="gchip"><span class="tag${G.rot.length > 5 ? ' lg' : ''}" data-p="tag">${quebra(G.rot)}</span><div data-p="sub"><b>Gaiola <span>${esc(G.codigo)}</span></b>${esc(M.mode === 'saida' ? deOnde(G) : lugarDaRota(G))}</div><button type="button" data-act="trocar">Trocar</button></div>`;
  h += `<div class="tools">${modos.map(m => `<button type="button" data-modo="${m[0]}" aria-pressed="${MODO === m[0]}">${m[2]}${m[1]}</button>`).join('')}<button type="button" data-act="digitar">${ICON.kb}Digitar</button></div>`;
  return MODO === 'foto' ? h + `<button type="button" class="big y" data-act="foto">${ICON.pic}Fotografar o QR</button>` : h;
}
function flash(c) { const v = $('#view'); v.classList.remove('flash', 'bad'); void v.offsetWidth; v.classList.add(c); }
function tirarErro() { const e = document.querySelector('.err'); if (e) e.remove(); }
function erro(msg, troca) {
  beep('bad'); flash('bad'); tirarErro();
  const e = document.createElement('div'); e.className = 'err'; e.setAttribute('role', 'alert');
  e.innerHTML = `${ICON.x}<span>${esc(msg)}</span>${troca ? `<button type="button" data-troca="${esc(troca)}">Usar ${esc(gaiolaDe(troca).codigo)}</button>` : ''}`;
  $('#card').append(e); mostrarCartao(); clearTimeout(errT); errT = setTimeout(() => e.remove(), 4200);
}
/** Bip certo no meio do caminho: um toque curto. O som de pronto fica para o resultado. */
function passo() { beep('tap'); flash('flash'); tirarErro(); }

// ---------- a chegada de um bip ----------
const PERGUNTAS = {ask: 1, opcoes: 1, corredor: 1, vaga: 1, vagaconf: 1};
function ocupada(src, msg) { if (src !== 'camera') { beep('bad'); toast(msg); } }
function aoBipar(raw, src) {
  if (parado) return;                                     // desconectado: nada é bipado
  raw = String(raw || '').replace(/[\r\n\t]+/g, '').trim(); if (!raw) return;
  if (!$('#tarde').hidden) return ocupada(src, 'Responda o aviso da tela primeiro.');
  if (!$('#rota').hidden) return;                         // digitando a rota: o bip vai para o campo da rota
  if (repetido(src, raw)) return;
  if (conectarPeloQR(raw)) return;
  if (src === 'leitor-rapido' && MODO !== 'leitor') { MODO = 'leitor'; ls.set('vol-modo', MODO); toast('Leitor do coletor detectado'); }
  if (M.view === 'bloq') retomar();                       // a gaiola bipada antes da tela vermelha entra primeiro
  entrar(raw, src);
}
function entrar(raw, src) {
  if (PERGUNTAS[M.view]) return ocupada(src, M.view === 'ask' ? 'Responda a pergunta da tela primeiro.' : `Escolha a vaga da ${M.g.rot} primeiro.`);
  if (M.view === 'busy' && !M.esp && (M.mode === 'chegada' || !gaiolaDe(raw))) {      // conferindo a gaiola de antes: este bip espera a vez
    if (M.espera) return ocupada(src, 'Espere a planilha responder.');
    M.espera = {raw, src}; return passo();
  }
  const gq = gaiolaDe(raw);
  if (gq && ULT && ULT.g === gq.codigo && ULT.modo === M.mode && Date.now() - ULT.t < 8000) { beep('tap'); return toast(ULT.msg); }     // a mesma gaiola de novo
  if (M.view !== 'scan') comecar();                       // resultado ou tela vermelha: o bip já é da próxima gaiola
  if (M.step === 1) return aoGaiola(raw, src);
  if (M.mode === 'saida') return aoExpedicao(raw, src);
  aoZona(raw, src);
}
function retomar() { const e = M.espera; M.espera = null; if (e) entrar(e.raw, e.src); }
/** O QR "Conectar coletor" do painel bipado aqui dentro: guarda a chave nova e manda o que estava na fila. */
function conectarPeloQR(raw) {
  const k = API.chaveDoTexto(raw);
  if (!k || raw.indexOf('/coletor') < 0) return false;
  API.definirChave(k); beep('ok'); toast('Coletor conectado.');
  atualizar(); filaEnviar();
  return true;
}
function aoZona(raw, src) {
  const gq = gaiolaDe(raw);
  if (gq && gq.codigo === M.g.codigo) { if (src !== 'camera' && Date.now() - M.g.t > 1500) erro('Essa gaiola já foi bipada. Agora bipe o QR da rua.'); return; }
  const z = zonaDe(raw);
  if (!z) {
    if (src === 'camera') suprimir(raw, 8000, 2);
    if (gq) return erro('Esse é o QR de outra gaiola. Bipe o QR da rua.', raw);
    return erro(pareceZona(raw) ? 'Esse Stage Zone não é do volumoso. Bipe o QR da rua.' : expedicaoDe(raw) ? 'Esse é o QR da expedição. No stage, bipe o QR da rua.' : 'Isso não é QR de rua. Bipe o QR da rua.');
  }
  if (z.tipo === 'tv') return erro('Esse QR é da área de TVs. Aqui é o volumoso: bipe o QR da rua.');
  M.z = {raw, z};
  bipar('stage', {raw: M.g.rs.join(' '), zona: raw});
}
/** Uma porta só para os três passos: o bip entra na fila e o resultado previsto aparece na hora. */
function bipar(acao, dados, mao) {
  const G = M.g;
  const x = {acao, body: Object.assign({gaiola: G.raw, uid: API.novoUid()}, dados), g: G.codigo, rs: G.rs, rot: G.rot, t0: Date.now() + DRIFT, mao: mao ? 1 : 0}, r = prever(x);
  x.sei = r ? 1 : 0;
  x.hid = histAdd({kind: acao, st: 'fila', rot: G.rot, msg: r ? curto(acao, r) : acao === 'stage' ? `→ ${M.z.z.label}` : acao === 'saida' ? 'a caminho' : `vaga ${dados.vaga}`,
    raw: G.raw, zona: dados.zona, g: G.codigo, volta: x.volta, vaga: dados.vaga});
  suprimir(G.raw, 8000, 1);                               // a câmera ainda vê a mesma gaiola: não começa outra volta com ela
  placa = {raw: dados.zona || dados.expedicao || '', t: Date.now()};
  porNaFila(x);
  if (r || x.off) return mostrarOk(x, r);
  M.esp = x; M.view = 'busy'; render();                   // só a planilha sabe (vai perguntar, ou a lista do dia ainda não chegou)
}
function mostrarOk(x, r) {
  const rot = r && r.cage ? rotulo(r.cage.r) : x.rot;
  M.esp = null; M.res = {x, r, ttl: 0, n: 0}; M.view = 'ok'; x.viu = 1;
  ULT = {g: x.g, modo: M.mode, t: Date.now(), msg: rot + (x.acao === 'saida' ? ' já foi expedida.' : x.acao === 'chegada' ? ` já está na vaga ${x.body.vaga}.` : r ? ` já está guardada na ${ondeEsta(r.cage)}.` : ' já foi bipada.')};
  if (x.acao === 'saida' && r) { guardarSaida(r.cage); drawFaltam(); }       // o pé do cartão passa para a rua de onde ela saiu
  tempoDoOk(x.off ? TTL.fila : aprendeu() ? TTL.dica : TTL[x.acao]);
  beep('ok'); flash('flash'); tirarErro(); render();
}
function tempoDoOk(ms) { M.res.ttl = ms; M.res.n++; clearTimeout(autoT); autoT = setTimeout(() => { if (M.view === 'ok') reset(); }, ms); }
/** A resposta da planilha chegou com o resultado ainda na tela: ajusta o que mudou. */
function refazerOk(ms) { if (ms) tempoDoOk(ms); remendar(viewOk()); }
/** A lista do dia chegou da planilha: a tela aberta se ajusta, sem recomeçar as animações. */
function acompanhar() {
  const G = M.g, v = M.view;
  if (!G || M.troca || v === 'ok' || v === 'busy' || v === 'ask') return;
  const e = gaiolaErrada(gaiolasAgora(), G.codigo, M.mode);                 // outro aparelho já bipou esta gaiola
  if (e) return telaVermelha(e);
  completar(G);
  if ((v !== 'scan' || M.step === 2) && remendar(TELAS[v]()) && v === 'opcoes') M.telaT = Date.now();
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
/** A vaga acabou de ser escolhida e ainda tem gaiola para chegar que vai sozinha para ela: o nome da rota dessa gaiola. Vazio: não tem. */
function aprendeu() {
  const {x, r} = M.res;
  if (!x.mao || !r || !r.cage) return '';
  const cs = gaiolasAgora(), meu = rotulo(r.cage.r);
  const vao = cs.filter(c => (c.st === 'arm' || c.st === 'cam') && c.r.some(k => r.cage.r.indexOf(k) >= 0) && vagaCerta(cs, c.r) === x.body.vaga).map(c => rotulo(c.r));
  return vao.indexOf(meu) >= 0 ? meu : vao[0] || '';
}
function viewOk() {
  const {x, r, ttl, n} = M.res, a = x.acao, c = r && r.cage, fila = !!x.off && FILA.indexOf(x) >= 0, verde = a === 'chegada' && !fila;
  const rot = c ? rotulo(c.r) : x.rot, p = r && r.resumo, vagas = c && a === 'saida' ? vagasDe(c.r) : '', dica = a === 'chegada' && !fila ? aprendeu() : '';
  const dest = a === 'stage' ? '→ ' + (c ? ondeEsta(c) : zonaDe(x.body.zona).label) : a === 'chegada' ? `Na vaga ${x.body.vaga} · expedida` : vagas ? `→ V${vagas.slice(1)}` : r ? '' : 'A caminho da vaga';
  const det = fila ? motivoDaFila() : !r ? '' : a === 'chegada' ? `${p.chegou} de ${p.total} ${p.chegou === 1 ? 'chegou' : 'chegaram'} · ${oQueFalta(r)}` : a === 'saida' ? '' : r.detalhe;   // na Saída, o que falta fica no pé do cartão
  return `<div class="res${verde ? ' verde' : ''}" data-p="res"><div class="ic${fila ? ' q' : a === 'saida' ? ' out' : ''}" data-p="ic">${fila ? ICON.wait : a === 'saida' ? ICON.out : ICON.ok}</div>
    <div class="rt">${quebra(rot)}${a === 'saida' && r ? ' <em>expedida!</em>' : ''}</div><div class="dest" data-p="dest">${esc(dest)}</div><div class="det" data-p="det">${esc(det)}</div>
    ${a === 'chegada' ? `<div class="dica" data-p="dica">${dica ? `As próximas ${esc(dica)} confirmam sozinhas: é só bipar.` : ''}</div>` : ''}
    ${a === 'stage' && c ? `<div class="mini" data-p="mini">${miniRua(c)}</div>` : ''}
    ${a === 'chegada' ? '<button type="button" class="big y" data-act="prox">Próxima gaiola</button><div class="row dois"><button type="button" class="big n" data-act="outra">Outra vaga</button><button type="button" class="big n" data-act="desfazer">Desfazer</button></div>'
    : '<div class="row"><button type="button" class="big n" data-act="desfazer">Desfazer</button><button type="button" class="big y" data-act="prox">Próxima gaiola</button></div>'}
    <div class="next" data-p="next"><i data-n="${n}" style="--ttl:${ttl}ms"></i></div></div>`;
}
// Stage que precisa de confirmação: tela de alerta (laranja), com o "não" em destaque quando o script prefere não.
const ALERTA = {'outra-rua': 'Essa rota já está em outra rua', 'letra-outra-rua': 'Essa letra está em outra rua', 'sombra-com-vaga': 'A rua ainda tem vaga'};
function viewAsk(r) {
  const sim = `<button type="button" class="big ${r.prefer === 'nao' ? 'n' : 'y'}" data-act="sim">${esc(r.sim || 'Sim')}</button>`,
    nao = `<button type="button" class="big ${r.prefer === 'nao' ? 'y' : 'n'}" data-act="nao">${esc(r.nao || 'Cancelar')}</button>`;
  const at = ALERTA[r.motivo];
  return `<div class="ask${at ? ' alerta' : ''}"${at ? ' role="alert"' : ''}><div class="ic">${ICON.warn}</div>${at ? `<p class="at">${esc(at)}</p>` : ''}<p>${esc(r.msg)}</p>${r.prefer === 'nao' ? nao + sim : sim + nao}</div>`;
}

// ---------- os botões do cartão ----------
const ATOS = {
  prox() { const e = M.espera; reset(); if (e) entrar(e.raw, e.src); },
  trocar() { suprimir(M.g.raw, 5000, 1); reset(); },
  cancelar() { suprimir(M.g.raw, 5000, 1); reset(); },
  digitar() { abrirDig(); },
  foto() { $('#foto').click(); },
  desfazer() { const id = M.res.x.hid; reset(); desfazer(id); },
  outra() { trocarVaga(HIST.find(h => h.id === M.res.x.hid)); },
  corredores() { if (M.view === 'vagaconf') { M.view = 'vaga'; render(); } else abrirVagas(); },
  sim() { bipar('stage', {raw: M.g.rs.join(' '), zona: M.z.raw, confirmar: true}); },        // só o stage pergunta (rota ou letra em outra rua, sombra com vaga)
  nao() { M.view = 'scan'; M.step = 2; M.z = null; render(); }
};
$('#card').addEventListener('click', e => {
  const b = e.target.closest('[data-troca],[data-modo],[data-corredor],[data-vaga],[data-act]'); if (!b) return;
  const d = b.dataset;
  if (d.troca) { tirarErro(); comecar(); return aoGaiola(d.troca, 'toque'); }
  if (d.modo) { MODO = d.modo; ls.set('vol-modo', MODO); ls.set('vol-modo-escolhido', true); if (MODO !== 'camera') camStop(); else camFail = false; return render(); }
  if (d.corredor) return escolherCorredor(+d.corredor);
  if (d.vaga) return escolherVaga(+d.vaga);
  if (M.view === 'ask' && cedo()) return;
  ATOS[d.act]();
});
