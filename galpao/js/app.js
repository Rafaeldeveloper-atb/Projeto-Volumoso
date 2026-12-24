// Galpão 3D do volumoso · TELA: vistas da câmera, passeio, andar por dentro, linha do tempo do turno, toque e mouse
// (escolher rua ou gaiola), cartão de informação e os botões de simular stage e saída. Monta tudo pelo núcleo.
// As gaiolas são de exemplo: nada aqui fala com a planilha. De onde se vê e como a câmera voa ficam em js/camera.js.
// Aberto pelo painel (?painel), somem os botões, a linha do tempo e o cartão: a vista vem por V3.vistas, e o toque vai para V3.ponte.
'use strict';
{
const $ = s => document.querySelector(s);
const carga = $('#carga'), cargaT = $('#cargaT'), cargaP = $('#cargaP');
function falhar(m) { if (window.V3 && V3.ponte) V3.ponte.caiu(m); cargaT.textContent = m; carga.classList.add('erro'); carga.classList.remove('fora'); }
function temWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; } }

if (!window.THREE || !window.GEO || !window.V3) falhar('Não deu para carregar o 3D. Recarregue a página.');
else if (!temWebGL()) falhar('Este aparelho não mostra 3D: o WebGL está desligado ou não existe nele.');
else V3.montar(tela, k => { cargaP.style.width = Math.round(6 + k * 94) + '%'; cargaT.textContent = `Montando o galpão… ${Math.round(k * 100)}%`; }).catch(e => falhar('Não deu para montar o galpão (' + e.message + ').'));

function tela(V3) {
  const {px, pz, RUAS, FILL_R, cam, ctl, cena, esc, CASA} = V3, calmo = V3.calmo, GA = V3.gaiolas || null, T = V3.tempo || null, M3 = THREE.MathUtils;
  if (V3.erros.length) { const e = document.createElement('p'); e.className = 'falhas'; e.textContent = 'Partes que não montaram: ' + V3.erros.join(' · '); document.body.appendChild(e); }

  // ===================== destaque: gaiola escolhida e área da rua =====================
  const plano = (o, cor) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: cor, transparent: true, opacity: o, depthWrite: false, toneMapped: false})); m.visible = false; m.renderOrder = 2; cena.add(m); return m; };
  const caixaSel = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({color: '#FFE600', toneMapped: false})); caixaSel.visible = false; caixaSel.renderOrder = 7; cena.add(caixaSel);
  const anelSel = new THREE.Mesh(new THREE.RingGeometry(1.62, 1.84, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#FFD200', transparent: true, depthWrite: false, toneMapped: false})); anelSel.visible = false; anelSel.renderOrder = 2; cena.add(anelSel);
  const ruaSel = plano(0.2, '#FFE600'), ruaBorda = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.LineBasicMaterial({color: '#FFC400', toneMapped: false})); ruaBorda.visible = false; cena.add(ruaBorda);
  let dica = null, dicaDe = null;                                                // etiqueta da gaiola sob o mouse ou escolhida
  function etiquetar(g) { if (g === dicaDe) return; if (dica) { cena.remove(dica); dica.material.map.dispose(); dica.material.dispose(); dica = null; } dicaDe = g; if (g && g.rota && !g.indo) { dica = V3.etiqueta(g.rota, g.fora ? 'fora' : 'normal'); cena.add(dica); } }

  // ===================== cartão de informação =====================
  const info = $('#info'); let sel = null, sobre = null;
  const dur = m => { m = Math.max(0, Math.round(m)); return m < 1 ? 'agora' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
  const cartao = html => { info.innerHTML = `<button type="button" class="x" data-fechar aria-label="Fechar">×</button>${html}`; info.hidden = false; };
  function mostrarGaiola(g) {
    sel = g; const p = g.p || g.a; let onde = 'Corredor de expedição', linhas = [];
    if (g.indo) { onde = 'A caminho da expedição'; linhas = [p ? `Saiu da Rua ${p.rua.n} · Lado ${p.rua.lado} às ${T.hora(p.fim)}` : 'Saindo pelo corredor de expedição']; }
    else if (g.rua) {
      onde = `Rua ${g.rua.n} · Lado ${g.rua.lado}`; const i = FILL_R.indexOf(g.k);
      linhas = [g.area === 's' ? 'Na área de sombras: a rua já tinha essa rota' : `Fileira de ${g.k < 9 ? 'cima' : 'baixo'}, ${(i % 9) + 1}ª a partir da esteira`];
      if (p) linhas.push(`Entrou no stage às ${T.hora(p.ini)} (há ${dur(T.t - p.ini)})`, p.fim >= T.DUR ? '' : `Sai às ${T.hora(p.fim)}`);
    }
    cartao(`<span class="tag${g.indo ? ' cam' : g.fora ? ' fora' : ''}">${esc(g.rota)}</span><h2>${esc(onde)}</h2>${linhas.filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('')}
      ${g.fora ? `<p class="alerta">Fora do lugar: a letra ${esc(g.rota.replace(/\d+/, ''))} está na Rua 3 · Lado B.</p>` : ''}
      <div class="acoes"><button type="button" data-perto>Ver de perto</button>${g.rua && p ? '<button type="button" class="esc" data-mandar>Mandar para a expedição</button>' : ''}</div>`);
    ruaSel.visible = ruaBorda.visible = false; caixaSel.visible = anelSel.visible = true;
  }
  function mostrarRua(r) {
    sel = r; const gs = r.gaiolas, n = a => gs.filter(g => g.area === a).length, rotas = [...new Set(gs.map(g => g.rota))].sort((a, b) => a.localeCompare(b, 'pt', {numeric: true}));
    const prox = T ? T.plano.filter(p => p.rua === r && p.g).sort((a, b) => a.fim - b.fim)[0] : null;
    cartao(`<div class="rt"><span class="rua">RUA<b>${r.n}</b></span><div><h2>Lado ${r.lado}</h2><p>${gs.length} ${gs.length === 1 ? 'gaiola' : 'gaiolas'} · ${rotas.length} ${rotas.length === 1 ? 'rota' : 'rotas'}</p></div></div>
      <p>${gs.length ? `${n('r')} de 18 vagas da rua${n('s') ? ` · ${n('s')} na sombra` : ''}` : 'Rua vazia nesta hora'}</p>${prox ? `<p>Próxima saída: <b>${esc(prox.rota)}</b> às ${T.hora(prox.fim)}</p>` : ''}
      <div class="chips">${rotas.map(x => `<button type="button" data-rota="${esc(x)}">${esc(x)}</button>`).join('')}</div><div class="acoes"><button type="button" data-perto>Ver de perto</button></div>`);
    const [x0, z0, x1, z1] = r.area; for (const o of [ruaSel, ruaBorda]) { o.position.set((x0 + x1) / 2, o === ruaSel ? 0.03 : 0.06, (z0 + z1) / 2); o.scale.set(x1 - x0, 1, z1 - z0); o.visible = true; } caixaSel.visible = anelSel.visible = false;
  }
  function fecharInfo() { sel = null; info.hidden = true; caixaSel.visible = anelSel.visible = ruaSel.visible = ruaBorda.visible = false; }
  V3.aoSumir = g => { if (sel === g) fecharInfo(); };
  function dePerto(o) {
    if (o.rota) return voar([o.x + 4.6, 6.4, o.z + 8.6], [o.x, 1.5, o.z], 1500);
    const [x0, z0, x1, z1] = o.area, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; voar([cx + (o.lado === 'B' ? -4 : 4), 15, cz + 19], [cx, 0.8, cz], 1600);
  }
  info.addEventListener('click', e => {
    if (e.target.closest('[data-fechar]')) return fecharInfo();
    if (e.target.closest('[data-perto]') && sel) { parar(); marcarVista(null); dePerto(sel); }
    if (e.target.closest('[data-mandar]') && sel && sel.p) { const g = sel; if (T.despachar(g.p)) { if (g.indo) mostrarGaiola(g); avisar(`${g.rota} a caminho da expedição`); } else avisar('Já há várias gaiolas no corredor. Tente em instantes.'); }
    const c = e.target.closest('[data-rota]'); if (c && sel && sel.gaiolas) { const g = sel.gaiolas.find(g => g.rota === c.dataset.rota); if (g) { mostrarGaiola(g); parar(); marcarVista(null); dePerto(g); } }
  });

  // ===================== aviso rápido =====================
  const aviso = $('#aviso'); let avisoT = 0;
  function avisar(t) { aviso.textContent = t; aviso.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('on'), 3400); }

  // ===================== linha do tempo =====================
  const barra = $('#tBarra'), hora = $('#tHora'), conta = $('#tConta');
  function desenharTempo() {
    if (!T) return; T.mudou = false; const h = T.hora(); if (hora.textContent !== h) hora.textContent = h; if (document.activeElement !== barra || !puxando) barra.value = T.t; barra.setAttribute('aria-valuetext', h); barra.style.setProperty('--p', (T.t / T.DUR * 100).toFixed(2) + '%');
    const c = T.conta(); conta.innerHTML = `<span><b>${c.stage}</b> no stage</span><span><b>${c.indo}</b> a caminho</span><span><b>${c.foi}</b> ${c.foi === 1 ? 'expedida' : 'expedidas'}</span>`;
  }
  let puxando = false, pedir = null;
  if (T && !V3.cfg.painel) {
    { const g = $('#tGraf'), c = g.getContext('2d'), W = g.width = 720, H = g.height = 60, n = 121, y = Array.from({length: n}, (_, i) => T.plano.filter(p => p.ini <= i * 6 && i * 6 < p.fim).length), mx = Math.max(...y);   // quantas gaiolas no stage em cada hora
      const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(255,214,0,.85)'); q.addColorStop(1, 'rgba(255,214,0,.12)'); c.fillStyle = q; c.beginPath(); c.moveTo(0, H); y.forEach((v, i) => c.lineTo(i / (n - 1) * W, H - v / mx * (H - 6))); c.lineTo(W, H); c.closePath(); c.fill(); c.strokeStyle = '#FFE600'; c.lineWidth = 2.5; c.beginPath(); y.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](i / (n - 1) * W, H - v / mx * (H - 6))); c.stroke(); }
    barra.addEventListener('input', () => { puxando = true; pedir = +barra.value; });
    barra.addEventListener('change', () => { puxando = false; });
    $('#bStage').addEventListener('click', () => { if (emCena('stage')) return; const p = T.stagear(); if (!p) return avisar('As ruas estão cheias nesta hora. Puxe a linha do tempo ou simule uma saída.'); avisar(`${p.rota} → ${p.area === 's' ? 'Sombra da rua' : 'Rua'} ${p.rua.n} · Lado ${p.rua.lado}`); if (p.g && !passeio && !pe) { marcarVista(null); voar([p.g.x + 9, 15, p.g.z + 19], [p.g.x, 1, p.g.z], 1300); } });
    $('#bSaida').addEventListener('click', () => { if (emCena('saida')) return; const p = T.despachar(); if (!p) return avisar(T.indo.length ? 'O corredor já tem várias gaiolas saindo.' : 'Nenhuma gaiola no stage nesta hora.'); avisar(`${p.rota} a caminho da expedição`); const a = T.indo[T.indo.length - 1]; if (a && !passeio && !pe) { marcarVista(null); voar([a.g.x + (p.rua.lado === 'B' ? -9 : 9), 14, a.g.z + 18], [a.g.x + (p.rua.lado === 'B' ? -3 : 3), 1, a.g.z + 2], 1300); } });
  } else $('#tempo').hidden = true;

  // ===================== vistas da câmera =====================
  const EX = px(1496.5), voar = V3.voar, NOMES = ['geral', 'planta', 'B', 'A', 'esteira', 'flow', 'big']; let passeio = null, vista = 'geral', tomou = false;      // tomou: no painel, quem está com a tela inteira ('passeio' ou 'dentro')
  { const filmar = V3.filmar; V3.filmar = (...o) => { const foi = filmar(...o); if (foi) marcarVista(null); return foi; }; }
  const botoes = [...document.querySelectorAll('.vistas button')];
  function marcarVista(v) { vista = v || vista; for (const b of botoes) { const on = b.dataset.v === v; b.setAttribute('aria-pressed', String(on)); if (on && b.scrollIntoView && innerWidth < 760) b.scrollIntoView({inline: 'center', block: 'nearest', behavior: calmo ? 'auto' : 'smooth'}); } }
  function irPara(v, ms) { marcarVista(NOMES.includes(v) ? v : null); return V3.vistas.ir(NOMES.includes(v) ? {tipo: v} : v, {ms}); }
  // a cena do botão, quando ela já está pronta (cenas/*.js); senão, o botão faz como sempre fez
  const COM_BOTAO = ['stage', 'parada', 'saida'], comCena = () => COM_BOTAO.some(n => V3.cenas.tocando(n));
  const emCena = nome => { const fim = !pe && !passeio && V3.cenas.tocar(nome, {fica: true}); if (!fim) return false; V3.replica.cena(true); fecharInfo(); marcarVista(null); fim.then(() => { V3.replica.cena(comCena()); if (V3.vistas.atual().tipo === 'cena' && !V3.naMao() && !comCena()) irPara('geral'); }); return true; };      // acabou: volta para a visão geral, se ninguém pegou a câmera
  /** Fechou o stage que já terminou: é a hora de o recebimento parar (cenas/parada.js), antes da saída. Fechou qualquer cena no meio: só volta para o mapa. */
  const fecharCena = () => { const terminou = V3.cenas.tocando('stage') && !V3.cenas.ocupado('stage'); COM_BOTAO.forEach(n => V3.cenas.parar(n)); if (terminou) emCena('parada'); }; $('#bFechar').addEventListener('click', fecharCena);
  // passeio: um voo baixo por dentro do galpão, numa volta só e rápida. A câmera
  // entra em cada setor, gira devagar lá dentro e dispara para o próximo: pico de velocidade no meio do caminho, freada na chegada. Nada de vista de
  // cima nem de volta por fora. Começa pelas ruas; pelo recebimento, PS, veículos e reatribuição ela só passa, no embalo.
  // Cada linha: setor, segundos até a linha seguinte, para onde ela olha (x e z), a distância, a inclinação e de que lado ela está, em graus
  // (0 = da frente do galpão, 90 = da direita, -90 = da esquerda). CALMA: ela passa devagar até a linha seguinte. A última linha emenda na primeira.
  const CALMA = 1.6, ROTA = [
    ['B', CALMA, 2, 19, 11.5, 30, -30], ['B', 0.9, -1, 13.5, 10.5, 29, -8], ['B', CALMA, -3, -8, 10, 28, 14], ['B', 0.9, -4, -13.5, 10, 28, 36],
    ['ps', 0.75, -25, -34.5, 13.5, 31, 52],                            // PS e entrada de veículos: só de passagem
    ['big', CALMA, -36, -20, 11, 30, 78], ['big', 0.9, -38.5, -13, 9.8, 28, 100], ['tintas', CALMA, -37, 13, 10.5, 29, 88], ['tintas', 0.75, -38.5, 19, 9.5, 28, 62],
    ['reatribuicao', 0.95, -31, 32.5, 10.5, 30, 36],                   // só de passagem
    ['xpt', CALMA, 4, 32.5, 11, 30, 14], ['xpt', 0.9, 12.5, 32.5, 10.3, 30, -10], ['A', CALMA, 29, 17, 11.5, 30, -34], ['A', 0.9, 31, 12, 10.5, 29, -56], ['A', CALMA, 33, -9, 10, 28, -30], ['A', 0.8, 32, -14.5, 10, 28, -8],
    ['recebimento', 0.75, 37, -32, 14, 34, 2],                         // só de passagem, por cima
    ['flow', CALMA, 17, -33, 11.5, 31, -12], ['flow', 0.9, 14, -32, 10, 30, -34], ['esteira', CALMA, 14.4, -11, 10.5, 28, -60], ['esteira', 1.1, 14.4, -3, 10, 28, -84]];
  const NR = ROTA.length, HORA = [0]; for (const l of ROTA) HORA.push(HORA[HORA.length - 1] + l[1]); const VOLTA = HORA[NR], CHEGA = 1500, linha = i => ROTA[(i + NR) % NR];      // CHEGA: milissegundos do voo até a primeira linha
  /** A velocidade ao passar por uma linha: a da parte calma encostada nela; nas de passagem, a do embalo. */
  function pressa(i, k) { const a = linha(i - 1), b = linha(i), c = linha(i + 1); return a[1] === CALMA ? (b[k] - a[k]) / CALMA : b[1] === CALMA ? (c[k] - b[k]) / CALMA : (c[k] - a[k]) / (a[1] + b[1]) * 1.6; }
  /** Onde a câmera está, e para onde olha, t segundos depois de começar. Nas partes calmas ela desliza; entre elas acelera, chega ao pico e freia, sem tranco. */
  function naRota(t) {
    if (calmo) { const l = HORA.slice(0, NR).filter((_, i) => ROTA[i][1] === CALMA); t = l[Math.floor(Math.max(0, t) / 5) % l.length]; }      // quem pede pouco movimento no aparelho: uma vista parada de cada setor, 5 segundos em cada
    t = ((t % VOLTA) + VOLTA) % VOLTA; let i = 0; while (HORA[i + 1] <= t) i++; const b = linha(i), c = linha(i + 1), w = b[1], u = (t - HORA[i]) / w, solta = u => u * (1 - u * u * (6 - 8 * u + 3 * u * u)), e = u * u * u * (10 - 15 * u + 6 * u * u);
    const [x, z, longe, el, giro] = [2, 3, 4, 5, 6].map(k => (w === CALMA ? b[k] + (c[k] - b[k]) * u : b[k] + (c[k] - b[k]) * e + pressa(i, k) * w * solta(u) - pressa(i + 1, k) * w * solta(1 - u)));
    const q = el * Math.PI / 180, g = giro * Math.PI / 180; return [[x + longe * Math.cos(q) * Math.sin(g), 1.2 + longe * Math.sin(q), z + longe * Math.cos(q) * Math.cos(g)], [x, 1.2, z], b[0]];
  }
  // As partes da volta, para a fluidez: [início, fim, se é calma, por onde a câmera passa na parte calma dali ou na próxima].
  const PARTES = calmo ? null : ROTA.map((l, i) => { let k = i; while (linha(k)[1] !== CALMA) k++; return [HORA[i], HORA[i + 1], k === i, [0, 0.5, 0.999].map(u => naRota(HORA[k % NR] + CALMA * u)[0])]; });
  const DURA = 1000 * (calmo ? ROTA.filter(l => l[1] === CALMA).length * 5 : VOLTA);      // uma volta, em milissegundos
  /** Para os testes: o passeio inteiro, sem precisar esperar por ele. */
  V3.rotaDoPasseio = {volta: VOLTA, onde: naRota, partes: PARTES};
  function comecarPasseio() {
    sairDeDentro(); if (!descanso) fecharInfo(); marcarVista('passeio');
    V3.fluidez.subir(); V3.passaPor = PARTES && PARTES[0][3]; V3.antecipa = 0.75; const [p, a] = naRota(0); passeio = {t: V3.agora() + CHEGA}; voar(p, a, CHEGA);
  }
  function parar() { V3.cenas.soltarCamera(); if (passeio) { passeio = null; ctl.autoRotate = false; V3.fluidez.passeio(); } }
  V3.pararPasseio = parar;
  /** O passeio está na tela, pelo botão ou pelo modo standby? Enquanto ele dura, a tela é só do galpão. */
  V3.noPasseio = () => !!passeio || V3.descansando();
  // Pediram outra vista com o passeio andando: ele para. No modo standby ele continua, e é para a vista nova que a câmera volta quando a pessoa mexer.
  // No painel, o passeio e o "por dentro" guardam de onde a câmera saiu: V3.vistas.sair() acaba com eles e a devolve ao ponto exato.
  let deOnde = null;
  { const ir = V3.vistas.ir, toma = v => v.tipo === 'passeio' || v.tipo === 'dentro';
    V3.vistas.ir = (v, o) => { if (toma(v)) deOnde = deOnde || (V3.cfg.painel ? V3.vistas.guardar() : null); else { deOnde = null; if (tomou) V3.ponte.filme(tomou = false); } if (v.tipo !== 'passeio') { if (V3.descansando()) { descanso.nova = v; return Promise.resolve(false); } if (passeio) parar(); } return ir(v, o); };
    V3.vistas.sair = ms => { if (!passeio && !pe) return Promise.resolve(false); const g = deOnde; deOnde = null; baixo = null; parar(); sairDeDentro(); V3.ponte.filme(tomou = false); return g ? V3.vistas.voltar(g, ms || 900) : ir({tipo: 'geral'}, {ms, preso: true}); }; }
  function passoPasseio(agora) {
    if (!passeio || V3.voando()) return; const s = Math.max(0, (agora - passeio.t) / 1000), t = s + 0.3 * (Math.exp(-s / 0.3) - 1), [p, a] = naRota(t); V3.fluidez.passeio(t, DURA / 1000, PARTES); cam.position.set(...p); ctl.target.set(...a); cam.lookAt(ctl.target);      // sai parada e pega velocidade em menos de um segundo
  }

  // ===================== por dentro: andar no galpão a pé =====================
  const OLHO = 4.15, joy = $('#joy'), bola = $('#joyB'), teclas = new Set(); let pe = null, vetor = [0, 0];
  function entrar(ja) {
    parar(); fecharInfo(); marcarVista('dentro'); ctl.enabled = false; pe = {x: px(813), z: pz(1470), yaw: -0.42, pitch: -0.06, ir: null, fase: 0, pronto: false}; document.body.classList.add('dentro');
    const d = direcao(pe); voar([pe.x, OLHO, pe.z], [pe.x + d[0] * 6, OLHO + d[1] * 6, pe.z + d[2] * 6], ja ? 1 : 2400, 62); avisar(matchMedia('(pointer: coarse)').matches ? 'Arraste para olhar · use o controle ou toque no chão para andar' : 'Arraste para olhar · W A S D ou setas para andar · clique no chão para ir até lá');
  }
  const direcao = q => [Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch)];
  V3.andandoPorDentro = () => !!pe; V3.sairDeDentro = sairDeDentro;
  function sairDeDentro() { if (!pe) return; pe = baixo = null; ctl.enabled = true; vetor = [0, 0]; teclas.clear(); document.body.classList.remove('dentro'); }
  const livre = (x, z) => {
    if (x < CASA.X0 + 1 || x > CASA.X1 - 1 || z < CASA.Z0 + 1 || z > CASA.Z1 - 0.4) return false;
    if (Math.abs(x - EX) < 1.35 && z > pz(185) && z < pz(1372)) return false;
    if (GA) for (const g of GA.lista) if (g && Math.abs(g.x - x) < 1.42 && Math.abs(g.z - z) < 1.24) return false;
    return true;
  };
  function andar(dt) {
    let f = 0, l = 0; if (teclas.has('w') || teclas.has('arrowup')) f++; if (teclas.has('s') || teclas.has('arrowdown')) f--; if (teclas.has('a')) l--; if (teclas.has('d')) l++; if (teclas.has('arrowleft')) pe.yaw -= dt * 1.7; if (teclas.has('arrowright')) pe.yaw += dt * 1.7;
    f += -vetor[1]; l += vetor[0]; const v = (teclas.has('shift') ? 13 : 7) * dt; let dx = 0, dz = 0;
    if (f || l) { pe.ir = null; const n = Math.max(1, Math.hypot(f, l)); dx = (Math.sin(pe.yaw) * f + Math.cos(pe.yaw) * l) / n * v; dz = (-Math.cos(pe.yaw) * f + Math.sin(pe.yaw) * l) / n * v; }
    else if (pe.ir) { const ax = pe.ir[0] - pe.x, az = pe.ir[1] - pe.z, d = Math.hypot(ax, az); if (d < 0.3) pe.ir = null; else { const p = Math.min(d, v * 1.25); dx = ax / d * p; dz = az / d * p; } }
    const x0 = pe.x, z0 = pe.z; if (dx && (livre(pe.x + dx, pe.z) || !livre(pe.x, pe.z))) pe.x += dx; if (dz && (livre(pe.x, pe.z + dz) || !livre(pe.x, pe.z))) pe.z += dz;
    pe.x = M3.clamp(pe.x, CASA.X0 + 1, CASA.X1 - 1); pe.z = M3.clamp(pe.z, CASA.Z0 + 1, CASA.Z1 - 0.4); const foi = Math.hypot(pe.x - x0, pe.z - z0); if (pe.ir && foi < v * 0.08) pe.ir = null; pe.fase += foi * 1.5;
    const d = direcao(pe); cam.position.set(pe.x, OLHO + (calmo ? 0 : Math.sin(pe.fase) * 0.055), pe.z); ctl.target.set(pe.x + d[0] * 6, cam.position.y + d[1] * 6, pe.z + d[2] * 6); cam.lookAt(ctl.target);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (tomou) { V3.vistas.sair(); return; } const video = passeio || V3.cenas.tocando('abertura'); parar(); fecharCena(); fecharInfo(); if (!video) V3.ponte.tecla('Escape'); return; } if (!pe || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (/^(w|a|s|d|arrow.*|shift)$/.test(k)) { teclas.add(k); if (k.startsWith('arrow')) e.preventDefault(); } });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
  { let id = null; const mover = e => { const r = joy.getBoundingClientRect(), k = r.width / 2; let x = (e.clientX - r.left - k) / k, y = (e.clientY - r.top - k) / k; const n = Math.max(1, Math.hypot(x, y)); vetor = [x / n, y / n]; bola.style.transform = `translate(${vetor[0] * 30}px,${vetor[1] * 30}px)`; };
    joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mover(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === id) mover(e); }); const fim = e => { if (e.pointerId !== id) return; id = null; vetor = [0, 0]; bola.style.transform = ''; }; joy.addEventListener('pointerup', fim); joy.addEventListener('pointercancel', fim); }
  /** Uma das vistas dos botões: 'geral', 'planta', 'B', 'A', 'esteira', 'flow', 'big', 'dentro' ou 'passeio'. */
  V3.irPara = (v, ms) => { if (v === 'passeio') { if (passeio) { parar(); marcarVista(null); } else comecarPasseio(); } else if (v === 'dentro') { if (!pe) entrar(ms === 1); } else { parar(); irPara(v, ms); } };
  botoes.forEach(b => b.addEventListener('click', () => V3.irPara(b.dataset.v)));

  // A placa de vídeo soltou a página: uma tela de espera, só enquanto ela volta (ver js/fluidez.js)
  V3.fluidez.aoPerder = (on, demais) => { carga.hidden = false; carga.classList.toggle('fora', !on); cargaT.textContent = demais ? 'Este aparelho está sem memória de vídeo. Feche outras abas e aplicativos e recarregue a página.' : 'Voltando…'; carga.classList.toggle('erro', !!demais); cargaP.style.width = '100%'; if (!on) setTimeout(() => { if (carga.classList.contains('fora')) carga.hidden = true; }, 700); };

  // ===================== toque e mouse: girar, escolher rua ou gaiola =====================
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), cv = V3.ren.domElement, chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3(); let baixo = null, mouseMudou = false;
  const porTela = e => ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  function alvo() {
    ray.setFromCamera(ptr, cam); let m = null;
    for (const p of V3.picaveis) for (const h of ray.intersectObjects(p.objetos, false)) { if (m && h.distance >= m.d) break; const o = p.resolver(h); if (o) { m = {o, d: h.distance}; break; } }
    return m ? m.o : null;
  }
  addEventListener('pointerdown', e => { if (e.target === cv && (V3.descansando() || V3.firme())) { baixo = null; e.stopPropagation(); } }, true);      // o toque que acorda o standby, ou que cai enquanto a câmera volta para o lugar, não chega ao mapa: não abre nem arrasta nada
  cv.addEventListener('pointerdown', e => { baixo = {x: e.clientX, y: e.clientY, ux: e.clientX, uy: e.clientY, id: e.pointerId, pinca: !!baixo}; if (pe) { if (!V3.voando()) cv.setPointerCapture(e.pointerId); return; } if (V3.cfg.painel || comCena()) return; parar(); V3.mexeram(); marcarVista(null); });      // no painel e durante uma cena, só um arrasto pega a câmera
  cv.addEventListener('pointermove', e => { if (pe && baixo && e.pointerId === baixo.id) { pe.yaw -= (e.clientX - baixo.ux) * 0.0042; pe.pitch = M3.clamp(pe.pitch + (e.clientY - baixo.uy) * 0.0036, -1.1, 1.1); baixo.ux = e.clientX; baixo.uy = e.clientY; } else if ((V3.cfg.painel || comCena()) && baixo && !baixo.mexeu && Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) >= 7) { baixo.mexeu = true; parar(); V3.mexeram(); } if (e.pointerType === 'mouse') { porTela(e); mouseMudou = true; } });
  cv.addEventListener('pointerup', e => {
    if (baixo && !baixo.mexeu && !baixo.pinca && e.pointerId === baixo.id && Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) < 7 && (V3.cfg.painel || pe || !comCena())) {      // durante uma cena, um toque no galpão não abre ficha nenhuma
      if (tomou === 'passeio') { baixo = null; V3.vistas.sair(); return; }      // no painel, um toque no meio do passeio sai dele
      porTela(e); const o = alvo(); if (V3.cfg.painel && !pe) V3.ponte.tocou(o || {tipo: 'nada'}); else if (!o || (pe && (!o.rota || V3.cfg.painel))) { fecharInfo(); if (pe && ray.ray.intersectPlane(chao, pt) && Math.hypot(pt.x - pe.x, pt.z - pe.z) < 60) pe.ir = [pt.x, pt.z]; } else if (o.rota) mostrarGaiola(o); else if (o.gaiolas) mostrarRua(o);
    }
    baixo = null;
  });
  cv.addEventListener('pointercancel', () => { baixo = null; });
  if (V3.cfg.painel) cv.addEventListener('pointerleave', () => { mouseMudou = false; V3.rotulos.sobre(null); });
  cv.addEventListener('wheel', () => { if (V3.descansando() || V3.firme() || pe || (V3.cfg.painel && !passeio)) return; parar(); V3.mexeram(); marcarVista(null); }, {passive: true});

  // ===================== quadro a quadro =====================
  let ult = 0;
  V3.animar((dt, t, agora) => {
    const voando = V3.voando();
    if (pe) { if (!voando) andar(dt); }
    else if (!voando) { ctl.update(); const A = ctl.target; A.x = M3.clamp(A.x, -52, 52); A.z = M3.clamp(A.z, -40, 44); A.y = M3.clamp(A.y, 0, 9); if (cam.position.y < 0.6) cam.position.y = 0.6; }
    passoPasseio(agora);
    if (T && pedir !== null) { T.ir(pedir); pedir = null; if (sel && sel.gaiolas) mostrarRua(sel); }
    if (T && !V3.cfg.painel && (T.mudou || agora - ult > 480)) { ult = agora; desenharTempo(); }
    const g = V3.cfg.painel || descanso ? null : sobre || (sel && sel.rota ? sel : null); etiquetar(g && GA && GA.lista[g.i] === g ? g : null);
    if (dica) { const d = dicaDe, h = M3.clamp(cam.position.distanceTo(d) * 0.026, 0.62, 3.2); dica.position.set(d.x, d.y + GA.CH + 0.4 + h / 2, d.z); dica.scale.set(h * dica.userData.r, h, 1); }
    if (sel && sel.rota && caixaSel.visible) { const q = 1 + 0.035 * Math.sin(agora / 230); caixaSel.position.set(sel.x, sel.y + GA.CH / 2 + 0.06, sel.z); caixaSel.rotation.y = sel.ry; caixaSel.scale.set(V3.GAIOLA.w * 1.09 * q, GA.CH * 1.03, V3.GAIOLA.d * 1.13 * q); anelSel.position.set(sel.x, 0.045, sel.z); anelSel.scale.setScalar(q); }
    if (mouseMudou && !baixo && !voando) { mouseMudou = false; const o = alvo(); sobre = o && o.rota ? o : null; if (V3.cfg.painel) V3.rotulos.sobre(o); cv.style.cursor = o && !(pe && V3.cfg.painel) ? 'pointer' : pe ? 'crosshair' : ''; }
  });

  // ===================== modo standby: 10 minutos sem ninguém tocar em nada =====================
  // Só com a pessoa no mapa e nada acontecendo: nem Ver tudo, Expedição ou Vagas, nem outra janela, nem cena, nem andando por dentro. O passeio começa
  // sozinho, com "Modo standby" escrito no canto de cima, à esquerda. Mexeu o mouse, tocou ou digitou: para na hora, e a tela volta ao ponto exato
  // onde a pessoa estava. Esse primeiro toque só acorda: não abre nem arrasta nada.
  const STANDBY = 600000, VOLTA_EM = 450; let descanso = null;
  V3.descansando = () => !!descanso;
  V3.animar(() => {
    const parado = V3.fluidez.semToque(), soMapa = !V3.fluidez.coberto && V3.ponte.ocioso();
    if (!descanso) {
      if (parado < STANDBY || !soMapa || pe || passeio || comCena() || V3.cfg.cena || V3.cenas.tocando('abertura')) return;
      const b = botoes.find(b => b.getAttribute('aria-pressed') === 'true'); descanso = {camera: V3.vistas.guardar(), botao: b ? b.dataset.v : null}; document.body.classList.add('filme'); V3.ponte.filme(true); comecarPasseio(); return;
    }
    if (parado > 1500 && soMapa) { if (!passeio) comecarPasseio(); return; }      // acabou uma volta: começa outra
    const {camera, botao, nova} = descanso; descanso = null; baixo = null; parar(); document.body.classList.remove('filme'); V3.ponte.filme(false); marcarVista(botao); ctl.enabled = false; (nova ? V3.vistas.ir(nova, {ms: VOLTA_EM, preso: true}) : V3.vistas.voltar(camera, VOLTA_EM)).then(() => { ctl.enabled = !pe; });
  }, true);

  // ===================== no painel: o passeio e o "por dentro" tomam a tela =====================
  // As barras do painel somem enquanto duram. O passeio do botão dá uma volta só. Quem arrasta o mapa no meio dele fica com a câmera ali mesmo.
  if (V3.cfg.painel) V3.animar(() => {
    if (passeio && !descanso && V3.agora() - passeio.t > DURA) V3.vistas.sair(1300);
    const quem = descanso ? false : pe ? 'dentro' : V3.noPasseio() ? 'passeio' : false; if (quem !== tomou) { tomou = quem; if (!quem) deOnde = null; V3.ponte.filme(quem); }
  }, true);

  // ===================== partida: a planta como no desenho, que ganha profundidade =====================
  if (V3.cfg.semUI) document.body.classList.add('semui'); if (V3.cfg.painel) document.body.classList.add('no-painel');
  async function ensaiar(nome) { document.body.classList.add('semui'); irPara('geral', 1); for (;;) if (!await V3.cenas.tocar(nome, null, {ensaio: true})) return; }      // ?cena=nome: a cena em volta sem fim, com o número de cada passo e o caminho riscado no chão
  {
    if (T && !V3.cfg.painel) desenharTempo();
    // Os primeiros quadros são os mais pesados: é quando a placa de vídeo prepara tudo. Eles passam atrás da tela de carregamento, até o galpão correr liso.
    const firme = V3.cfg.passo ? Promise.resolve() : (async () => { const ini = performance.now(), l = []; let antes = ini, bons = 0; while (bons < 4 && antes - ini < 2200) { await new Promise(requestAnimationFrame); const t = performance.now(), ms = t - antes; l.push(ms); bons = ms < 40 ? bons + 1 : 0; antes = t; } V3.fluidez.lento = bons < 4 && !V3.cfg.rapido && !(l.slice(-5).sort((a, b) => a - b)[2] < 120); })();      // lento: menos de 8 quadros por segundo
    // O voo da abertura começa antes de a tela de carregamento sair: ninguém vê a visão geral piscar antes dele. Carga comprida demais, ou placa que não dá conta: sem voo.
    const voa = () => V3.cfg.abertura && !calmo && !V3.fluidez.lento && (V3.cfg.rapido || performance.now() < 12000) && V3.vistas.atual().tipo === 'geral';
    firme.then(() => { if (voa()) V3.vistas.abertura(); else if (V3.cfg.abertura) V3.ponte.filme(false); V3.fluidez.aprender(); V3.fluidez.abriu = performance.now(); carga.classList.add('fora'); setTimeout(() => { carga.hidden = true; }, 700); });
    const volta = (() => { try { const v = JSON.parse(sessionStorage.getItem('galpao4d.volta')); return v && Date.now() - v.quando < 60000 ? v : null; } catch (e) { return null; } })();      // a página se abriu de novo porque a placa de vídeo soltou: volta para onde estava
    if (volta && !V3.cfg.painel && !V3.travado) { irPara('geral', 1); if (T && volta.hora !== null) { T.ir(volta.hora); desenharTempo(); } voar(volta.p, volta.a, 1); marcarVista(null); return; }
    const pedida = NOMES.includes(V3.cfg.vista) ? V3.cfg.vista : '', v = pedida || (calmo || V3.cfg.painel ? 'geral' : 'planta');
    if (V3.travado) return; if (V3.cfg.vista === 'dentro') entrar(true); else { irPara(v, 1); if (V3.cfg.cena) ensaiar(V3.cfg.cena); else if (v === 'planta' && !pedida) firme.then(() => setTimeout(() => { if (!baixo && !V3.voando() && vista === 'planta') irPara('geral', 2600); }, 700)); }
  }
}
}
