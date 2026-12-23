// Galpão 3D do volumoso · TELA: vistas da câmera, passeio, andar por dentro, linha do tempo do turno, toque e mouse
// (escolher rua ou gaiola), cartão de informação e os botões de simular stage e saída. Monta tudo pelo núcleo.
// As gaiolas são de exemplo: nada aqui fala com a planilha. As cenas (cenas/*.js) pedem a câmera por V3.filmar.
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
    if (g.indo) { onde = `A caminho da vaga ${g.cam}`; linhas = [p ? `Saiu da Rua ${p.rua.n} · Lado ${p.rua.lado} às ${T.hora(p.fim)}` : 'Saindo pelo corredor de expedição']; }
    else if (g.rua) {
      onde = `Rua ${g.rua.n} · Lado ${g.rua.lado}`; const i = FILL_R.indexOf(g.k);
      linhas = [g.area === 's' ? 'Na área de sombras: a rua já tinha essa rota' : `Fileira de ${g.k < 9 ? 'cima' : 'baixo'}, ${(i % 9) + 1}ª a partir da esteira`];
      if (p) linhas.push(`Entrou no stage às ${T.hora(p.ini)} (há ${dur(T.t - p.ini)})`, p.fim >= T.DUR ? '' : `Sai às ${T.hora(p.fim)} para a vaga ${p.vaga}`);
    }
    cartao(`<span class="tag${g.indo ? ' cam' : g.fora ? ' fora' : ''}">${esc(g.rota)}</span><h2>${esc(onde)}</h2>${linhas.filter(Boolean).map(l => `<p>${esc(l)}</p>`).join('')}
      ${g.fora ? `<p class="alerta">Fora do lugar: a letra ${esc(g.rota.replace(/\d+/, ''))} está na Rua 3 · Lado B.</p>` : ''}
      <div class="acoes"><button type="button" data-perto>Ver de perto</button>${g.rua && p ? '<button type="button" class="esc" data-mandar>Mandar para a vaga</button>' : ''}</div>`);
    ruaSel.visible = ruaBorda.visible = false; caixaSel.visible = anelSel.visible = true;
  }
  function mostrarRua(r) {
    sel = r; const gs = r.gaiolas, n = a => gs.filter(g => g.area === a).length, rotas = [...new Set(gs.map(g => g.rota))].sort((a, b) => a.localeCompare(b, 'pt', {numeric: true}));
    const prox = T ? T.plano.filter(p => p.rua === r && p.g).sort((a, b) => a.fim - b.fim)[0] : null;
    cartao(`<div class="rt"><span class="rua">RUA<b>${r.n}</b></span><div><h2>Lado ${r.lado}</h2><p>${gs.length} ${gs.length === 1 ? 'gaiola' : 'gaiolas'} · ${rotas.length} ${rotas.length === 1 ? 'rota' : 'rotas'}</p></div></div>
      <p>${gs.length ? `${n('r')} de 18 vagas da rua${n('s') ? ` · ${n('s')} na sombra` : ''}` : 'Rua vazia nesta hora'}</p>${prox ? `<p>Próxima saída: <b>${esc(prox.rota)}</b> às ${T.hora(prox.fim)}, vaga ${prox.vaga}</p>` : ''}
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
    if (e.target.closest('[data-mandar]') && sel && sel.p) { const g = sel; if (T.despachar(g.p)) { if (g.indo) mostrarGaiola(g); avisar(`${g.rota} a caminho da vaga ${g.cam}`); } else avisar(T.indo.length >= 5 ? 'Já há várias gaiolas no corredor. Tente em instantes.' : 'Há gaiolas na frente dela: as do lado do corredor saem primeiro.'); }
    const c = e.target.closest('[data-rota]'); if (c && sel && sel.gaiolas) { const g = sel.gaiolas.find(g => g.rota === c.dataset.rota); if (g) { mostrarGaiola(g); parar(); marcarVista(null); dePerto(g); } }
  });

  // ===================== aviso rápido =====================
  const aviso = $('#aviso'); let avisoT = 0;
  function avisar(t) { aviso.textContent = t; aviso.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('on'), 3400); }

  // ===================== linha do tempo =====================
  const barra = $('#tBarra'), play = $('#tPlay'), ritmo = $('#tRitmo'), hora = $('#tHora'), conta = $('#tConta');
  function desenharTempo() {
    if (!T) return; T.mudou = false; const h = T.hora(); if (hora.textContent !== h) hora.textContent = h; if (document.activeElement !== barra || !puxando) barra.value = T.t; barra.setAttribute('aria-valuetext', h); barra.style.setProperty('--p', (T.t / T.DUR * 100).toFixed(2) + '%');
    const c = T.conta(); conta.innerHTML = `<span><b>${c.stage}</b> no stage</span><span><b>${c.indo}</b> a caminho</span><span><b>${c.foi}</b> ${c.foi === 1 ? 'expedida' : 'expedidas'}</span>`;
  }
  let puxando = false, pedir = null;
  const botaoPlay = () => { play.classList.toggle('pausado', !T.tocando); play.setAttribute('aria-label', T.tocando ? 'Pausar o turno' : 'Continuar o turno'); };
  if (T && !V3.cfg.painel) {
    { const g = $('#tGraf'), c = g.getContext('2d'), W = g.width = 720, H = g.height = 60, n = 121, y = Array.from({length: n}, (_, i) => T.plano.filter(p => p.ini <= i * 6 && i * 6 < p.fim).length), mx = Math.max(...y);   // quantas gaiolas no stage em cada hora
      const q = c.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(255,214,0,.85)'); q.addColorStop(1, 'rgba(255,214,0,.12)'); c.fillStyle = q; c.beginPath(); c.moveTo(0, H); y.forEach((v, i) => c.lineTo(i / (n - 1) * W, H - v / mx * (H - 6))); c.lineTo(W, H); c.closePath(); c.fill(); c.strokeStyle = '#FFE600'; c.lineWidth = 2.5; c.beginPath(); y.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](i / (n - 1) * W, H - v / mx * (H - 6))); c.stroke(); }
    if (calmo) T.tocando = false; botaoPlay();
    play.addEventListener('click', () => { T.tocando = !T.tocando; botaoPlay(); avisar(T.tocando ? 'Turno andando' : 'Turno parado'); });
    ritmo.addEventListener('click', () => { const l = T.RITMOS; T.ritmo = l[(l.indexOf(T.ritmo) + 1) % l.length]; ritmo.textContent = T.ritmo + '×'; if (!T.tocando) { T.tocando = true; botaoPlay(); } });
    barra.addEventListener('input', () => { puxando = true; pedir = +barra.value; });
    barra.addEventListener('change', () => { puxando = false; });
    $('#bStage').addEventListener('click', () => { if (emCena('stage')) return; const p = T.stagear(); if (!p) return avisar('As ruas estão cheias nesta hora. Puxe a linha do tempo ou simule uma saída.'); avisar(`${p.rota} → ${p.area === 's' ? 'Sombra da rua' : 'Rua'} ${p.rua.n} · Lado ${p.rua.lado}`); if (p.g && !passeio && !pe) { marcarVista(null); voar([p.g.x + 9, 15, p.g.z + 19], [p.g.x, 1, p.g.z], 1300); } });
    $('#bSaida').addEventListener('click', () => { if (emCena('saida')) return; const p = T.despachar(); if (!p) return avisar(T.indo.length ? 'O corredor já tem várias gaiolas saindo.' : 'Nenhuma gaiola no stage nesta hora.'); avisar(`${p.rota} a caminho da vaga ${p.vaga}`); const a = T.indo[T.indo.length - 1]; if (a && !passeio && !pe) { marcarVista(null); voar([a.g.x + (p.rua.lado === 'B' ? -9 : 9), 14, a.g.z + 18], [a.g.x + (p.rua.lado === 'B' ? -3 : 3), 1, a.g.z + 2], 1300); } });
  } else $('#tempo').hidden = true;

  // ===================== vistas da câmera =====================
  const EX = px(1496.5);
  const VISTAS = {
    geral: {tudo: A => 40 + 13 * M3.clamp((1.9 - A) / 1.1, 0, 1) - 6 * M3.clamp((A - 1.9) / 0.7, 0, 1), giro: 0.03, fov: 30},                 // o galpão inteiro: A = largura ÷ altura do espaço livre
    planta: {tudo: () => 46.4, giro: 0, fov: 10},                                                         // a mesma inclinação do desenho
    B: {p: [px(560), 27, pz(1620)], a: [px(1130), 0, pz(745)]},
    A: {p: [px(1690), 26, pz(1660)], a: [px(1895), 0, pz(800)]},
    esteira: {p: [EX - 9.5, 14.5, pz(1690)], a: [EX - 0.4, 0, pz(960)]},
    big: {p: [px(690), 21, pz(1250)], a: [px(300), 0, pz(640)]},
    flow: {p: [px(1440), 15, pz(640)], a: [px(1560), 1, pz(180)]},
  };
  const fovDe = v => v || (cam.aspect < 1 ? 52 : innerWidth < 760 ? 46 : 38);
  let voo = null, passeio = null, vista = 'geral';
  function voar(p, a, ms, fov) { voo = {p0: cam.position.clone(), a0: ctl.target.clone(), p1: new THREE.Vector3(...p), a1: new THREE.Vector3(...a), f0: cam.fov, f1: fovDe(fov), lente: fov || null, t0: V3.agora(), ms: calmo ? 1 : ms}; }
  V3.filmar = (p, a, seg, fov) => { if (pe) return false; const q = lugar({p, a}); marcarVista(null); voar(q.p, q.a, seg * 1000, fov); return true; };      // a câmera de uma cena; quem anda por dentro continua com a sua
  V3.pararVoo = () => { parar(); voo = null; };
  function passoVoo(agora) {
    if (!voo) return false;
    const k = Math.min(1, (agora - voo.t0) / voo.ms), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    if (voo.f0 !== voo.f1) { // lente muda junto: a distância acompanha para a imagem não pular
      const m = f => Math.tan(f * Math.PI / 360), f = Math.atan(m(voo.f0) + (m(voo.f1) - m(voo.f0)) * e) * 360 / Math.PI, d0 = voo.p0.clone().sub(voo.a0), d1 = voo.p1.clone().sub(voo.a1), s0 = d0.length() * m(voo.f0), s1 = d1.length() * m(voo.f1), dir = d0.normalize().lerp(d1.normalize(), e).normalize();
      ctl.target.lerpVectors(voo.a0, voo.a1, e); cam.position.copy(ctl.target).addScaledVector(dir, (s0 + (s1 - s0) * e) / m(f)); cam.fov = f; cam.updateProjectionMatrix();
    } else { cam.position.lerpVectors(voo.p0, voo.p1, e); cam.position.y += Math.sin(Math.PI * e) * Math.min(14, voo.p0.distanceTo(voo.p1) * 0.13); ctl.target.lerpVectors(voo.a0, voo.a1, e); }
    V3.lente = k >= 1 ? voo.lente : cam.fov; cam.lookAt(ctl.target); if (k >= 1) voo = null; return true;
  }
  const botoes = [...document.querySelectorAll('.vistas button')];
  function marcarVista(v) { vista = v || vista; for (const b of botoes) { const on = b.dataset.v === v; b.setAttribute('aria-pressed', String(on)); if (on && b.scrollIntoView && innerWidth < 760) b.scrollIntoView({inline: 'center', block: 'nearest', behavior: calmo ? 'auto' : 'smooth'}); } }
  // onde a câmera fica em cada vista; as do galpão inteiro recuam e se centram até ele caber entre o topo e a linha do tempo
  const CANTOS = [[px(92), 11.4, CASA.Z0], [px(380), 11.4, CASA.Z0]], prova = new THREE.PerspectiveCamera(), canto = new THREE.Vector3(); for (const x of [CASA.X0 - 1, CASA.X1 + 1]) for (const z of [CASA.Z0 - 1, CASA.Z1 + 0.8]) for (const y of [-0.8, 7.1]) CANTOS.push([x, y, z]);
  function espacoLivre() { const t = $('.topo').getBoundingClientRect(), b = $('.baixo').getBoundingClientRect(), H = innerHeight, y0 = t.height ? t.bottom + 8 : 6, y1 = b.height ? b.top - 8 : H - 6; return y1 - y0 > H * 0.35 ? [y0, y1] : [0, H]; }
  function lugar(V) {
    if (!V.tudo) { const A = V3.larguraLivre(), f = A >= 1.45 ? 1 : A >= 1 ? 1.14 : A >= 0.7 ? 1.3 : 1.5; return {p: [0, 1, 2].map(i => V.a[i] + (V.p[i] - V.a[i]) * f), a: V.a}; }
    const [y0, y1] = espacoLivre(), W = innerWidth, H = innerHeight, alto = 1 - 2 * y0 / H, baixo = 1 - 2 * y1 / H, larg = 1 - 16 / W, el = V.tudo(W / (y1 - y0)) * Math.PI / 180, m = Math.tan(V.fov * Math.PI / 360);
    const dir = new THREE.Vector3(Math.sin(V.giro) * Math.cos(el), Math.sin(el), Math.cos(V.giro) * Math.cos(el)), a = new THREE.Vector3(0, 0, 4), e = prova.matrixWorld.elements; let d = 60 / m; prova.fov = V.fov; prova.aspect = W / H; prova.far = 5000; prova.updateProjectionMatrix();
    for (let i = 0; i < 16; i++) {
      prova.position.copy(a).addScaledVector(dir, d); prova.lookAt(a); prova.updateMatrixWorld(); let xa = 9, xb = -9, ya = 9, yb = -9;
      for (const c of CANTOS) { canto.set(...c).project(prova); xa = Math.min(xa, canto.x); xb = Math.max(xb, canto.x); ya = Math.min(ya, canto.y); yb = Math.max(yb, canto.y); }
      const sx = (xa + xb) / 2 * d * m * prova.aspect, sy = ((ya + yb) - (alto + baixo)) / 2 * d * m; a.x += e[0] * sx + e[4] * sy; a.y += e[1] * sx + e[5] * sy; a.z += e[2] * sx + e[6] * sy; d *= Math.max((xb - xa) / (2 * larg), (yb - ya) / (alto - baixo));
    }
    const p = a.clone().addScaledVector(dir, d); a.addScaledVector(dir, -a.y / dir.y); return {p: p.toArray(), a: a.toArray()};      // o alvo desce até o piso, na mesma linha de visão
  }
  function irPara(v, ms = 1900) { sairDeDentro(); const V = VISTAS[v] || v; marcarVista(VISTAS[v] ? v : null); const q = lugar(V); voar(q.p, q.a, ms, V.fov); }
  let larguraDe = innerWidth, alturaDe = innerHeight, medeT = 0;
  addEventListener('resize', () => { clearTimeout(medeT); medeT = setTimeout(() => { if (Math.abs(innerWidth - larguraDe) < 8 && Math.abs(innerHeight - alturaDe) < 130) return; larguraDe = innerWidth; alturaDe = innerHeight; if (!pe && !passeio && VISTAS[vista] && VISTAS[vista].tudo && botoes.some(b => b.dataset.v === vista && b.getAttribute('aria-pressed') === 'true')) irPara(vista, 700); }, 180); });      // a janela mudou: encaixa de novo
  // a cena do botão, quando ela já está pronta (cenas/*.js); senão, o botão faz como sempre fez
  const emCena = nome => { if (pe || passeio || !V3.cenas.tocar(nome)) return false; fecharInfo(); marcarVista(null); return true; };
  // passeio: o vídeo do processo (cenas/passeio.js) ou, enquanto ele não está pronto, uma volta pelas vistas, girando devagar em cada uma
  const ROTEIRO = ['geral', 'flow', 'big', 'B', 'esteira', 'A', 'planta'];
  function comecarPasseio() {
    sairDeDentro(); fecharInfo(); marcarVista('passeio'); const video = V3.cenas.tocar('passeio'); if (video) { video.then(ate => { if (vista !== 'passeio') return; if (ate) irPara('geral'); else marcarVista(null); }); return; }
    passeio = {i: 0, t: V3.agora()}; const q = lugar(VISTAS.geral); voar(q.p, q.a, 2600, VISTAS.geral.fov);
  }
  function parar() { V3.cenas.parar('passeio'); V3.cenas.soltarCamera(); if (passeio) { passeio = null; ctl.autoRotate = false; } }
  function passoPasseio(agora) { if (!passeio || voo) return; ctl.autoRotate = !calmo; if (agora - passeio.t < 2800 + 5200) return; passeio.i = (passeio.i + 1) % ROTEIRO.length; passeio.t = agora; ctl.autoRotate = false; const V = VISTAS[ROTEIRO[passeio.i]], q = lugar(V); voar(q.p, q.a, 2800, V.fov); }

  // ===================== por dentro: andar no galpão a pé =====================
  const OLHO = 4.15, joy = $('#joy'), bola = $('#joyB'), teclas = new Set(); let pe = null, vetor = [0, 0];
  function entrar() {
    parar(); fecharInfo(); marcarVista('dentro'); ctl.enabled = false; pe = {x: px(813), z: pz(1470), yaw: -0.42, pitch: -0.06, ir: null, fase: 0, pronto: false}; document.body.classList.add('dentro');
    const d = direcao(pe); voar([pe.x, OLHO, pe.z], [pe.x + d[0] * 6, OLHO + d[1] * 6, pe.z + d[2] * 6], 2400, 62); avisar(V3.fraco ? 'Arraste para olhar · use o controle ou toque no chão para andar' : 'Arraste para olhar · W A S D ou setas para andar · clique no chão para ir até lá');
  }
  const direcao = q => [Math.sin(q.yaw) * Math.cos(q.pitch), Math.sin(q.pitch), -Math.cos(q.yaw) * Math.cos(q.pitch)];
  function sairDeDentro() { if (!pe) return; pe = null; ctl.enabled = true; vetor = [0, 0]; teclas.clear(); document.body.classList.remove('dentro'); }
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
  addEventListener('keydown', e => { if (e.key === 'Escape') { const video = passeio || ['passeio', 'abertura'].some(n => V3.cenas.tocando(n)); parar(); fecharInfo(); if (!video) V3.ponte.tecla('Escape'); return; } if (!pe || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const k = e.key.toLowerCase(); if (/^(w|a|s|d|arrow.*|shift)$/.test(k)) { teclas.add(k); if (k.startsWith('arrow')) e.preventDefault(); } });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
  { let id = null; const mover = e => { const r = joy.getBoundingClientRect(), k = r.width / 2; let x = (e.clientX - r.left - k) / k, y = (e.clientY - r.top - k) / k; const n = Math.max(1, Math.hypot(x, y)); vetor = [x / n, y / n]; bola.style.transform = `translate(${vetor[0] * 30}px,${vetor[1] * 30}px)`; };
    joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); mover(e); }); joy.addEventListener('pointermove', e => { if (e.pointerId === id) mover(e); }); const fim = e => { if (e.pointerId !== id) return; id = null; vetor = [0, 0]; bola.style.transform = ''; }; joy.addEventListener('pointerup', fim); joy.addEventListener('pointercancel', fim); }
  /** Uma das vistas dos botões ('geral', 'planta', 'B', 'A', 'esteira', 'flow', 'big', 'dentro' ou 'passeio') ou {p: onde fica a câmera, a: para onde olha}. */
  V3.irPara = (v, ms) => { if (v === 'passeio') { if (passeio) { parar(); marcarVista(null); } else comecarPasseio(); } else if (v === 'dentro') { if (!pe) entrar(); } else { parar(); irPara(v, ms); } };
  botoes.forEach(b => b.addEventListener('click', () => V3.irPara(b.dataset.v)));

  // ===================== toque e mouse: girar, escolher rua ou gaiola =====================
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), cv = V3.ren.domElement, chao = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3(); let baixo = null, mouseMudou = false;
  const porTela = e => ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  function alvo() {
    ray.setFromCamera(ptr, cam); let m = null;
    for (const p of V3.picaveis) for (const h of ray.intersectObjects(p.objetos, false)) { if (m && h.distance >= m.d) break; const o = p.resolver(h); if (o) { m = {o, d: h.distance}; break; } }
    return m ? m.o : null;
  }
  cv.addEventListener('pointerdown', e => { baixo = {x: e.clientX, y: e.clientY, ux: e.clientX, uy: e.clientY, id: e.pointerId}; if (pe) { if (!voo) cv.setPointerCapture(e.pointerId); return; } const andava = passeio; parar(); voo = null; if (andava || vista) marcarVista(null); });
  cv.addEventListener('pointermove', e => { if (pe && baixo && e.pointerId === baixo.id) { pe.yaw -= (e.clientX - baixo.ux) * 0.0042; pe.pitch = M3.clamp(pe.pitch + (e.clientY - baixo.uy) * 0.0036, -1.1, 1.1); baixo.ux = e.clientX; baixo.uy = e.clientY; } if (e.pointerType === 'mouse') { porTela(e); mouseMudou = true; } });
  cv.addEventListener('pointerup', e => {
    if (baixo && Math.hypot(e.clientX - baixo.x, e.clientY - baixo.y) < 7) {
      porTela(e); const o = alvo(); if (V3.cfg.painel) V3.ponte.tocou(o || {tipo: 'nada'}); else if (!o || (pe && !o.rota)) { fecharInfo(); if (pe && ray.ray.intersectPlane(chao, pt) && Math.hypot(pt.x - pe.x, pt.z - pe.z) < 60) pe.ir = [pt.x, pt.z]; } else if (o.rota) mostrarGaiola(o); else if (o.gaiolas) mostrarRua(o);
    } else if (baixo) V3.ponte.saiu();
    baixo = null;
  });
  cv.addEventListener('pointercancel', () => { baixo = null; });
  cv.addEventListener('wheel', () => { if (pe) return; parar(); voo = null; marcarVista(null); V3.ponte.saiu(); }, {passive: true});

  // ===================== quadro a quadro =====================
  let ult = 0;
  V3.animar((dt, t, agora) => {
    const voando = passoVoo(agora);
    if (pe) { if (!voando) andar(dt); }
    else if (!voando) { ctl.update(); const A = ctl.target; A.x = M3.clamp(A.x, -52, 52); A.z = M3.clamp(A.z, -40, 44); A.y = M3.clamp(A.y, 0, 9); if (cam.position.y < 0.6) cam.position.y = 0.6; }
    passoPasseio(agora);
    if (T && pedir !== null) { T.ir(pedir, false); pedir = null; if (sel && sel.gaiolas) mostrarRua(sel); }
    if (T && !V3.cfg.painel && (T.mudou || agora - ult > 480)) { ult = agora; desenharTempo(); }
    const g = sobre || (sel && sel.rota ? sel : null); etiquetar(g && GA && GA.lista[g.i] === g ? g : null);
    if (dica) { const d = dicaDe, h = M3.clamp(cam.position.distanceTo(d) * 0.026, 0.62, 3.2); dica.position.set(d.x, d.y + GA.CH + 0.4 + h / 2, d.z); dica.scale.set(h * dica.userData.r, h, 1); }
    if (sel && sel.rota && caixaSel.visible) { const q = 1 + 0.035 * Math.sin(agora / 230); caixaSel.position.set(sel.x, sel.y + GA.CH / 2 + 0.06, sel.z); caixaSel.rotation.y = sel.ry; caixaSel.scale.set(V3.GAIOLA.w * 1.09 * q, GA.CH * 1.03, V3.GAIOLA.d * 1.13 * q); anelSel.position.set(sel.x, 0.045, sel.z); anelSel.scale.setScalar(q); }
    if (mouseMudou && !baixo && !voando) { mouseMudou = false; const o = alvo(); sobre = o && o.rota ? o : null; cv.style.cursor = o ? 'pointer' : pe ? 'crosshair' : ''; }
  });

  // ===================== partida: a planta como no desenho, que ganha profundidade =====================
  if (V3.cfg.semUI) document.body.classList.add('semui');
  async function ensaiar(nome) { document.body.classList.add('semui'); irPara('geral', 1); for (;;) if (!await V3.cenas.tocar(nome, null, {ensaio: true})) return; }      // ?cena=nome: a cena em volta sem fim, com o número de cada passo e o caminho riscado no chão
  {
    if (T && !V3.cfg.painel) desenharTempo(); carga.classList.add('fora'); setTimeout(() => { carga.hidden = true; }, 700);
    const pedida = VISTAS[V3.cfg.vista] ? V3.cfg.vista : '', v = pedida || (calmo || V3.cfg.painel ? 'geral' : 'planta'), pousar = () => { const V = VISTAS[v], q = lugar(V); cam.position.set(...q.p); ctl.target.set(...q.a); V3.lente = V.fov || null; cam.fov = fovDe(V.fov); cam.updateProjectionMatrix(); cam.lookAt(ctl.target); marcarVista(v); };
    if (V3.travado) return; if (V3.cfg.vista === 'dentro') { entrar(); voo.ms = 1; } else { pousar(); if (V3.cfg.cena) ensaiar(V3.cfg.cena); else if (v === 'planta' && !pedida) setTimeout(() => { if (!baixo && !voo && vista === 'planta') irPara('geral', 3400); }, 1500); }
  }
}
}
