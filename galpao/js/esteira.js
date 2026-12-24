// Galpão 3D do volumoso · ESTEIRAS: a esteira central (correia preta, laterais azuis, ESTEIRA em amarelo), a mesa de
// roletes de cima (bancada) e a de baixo (goleiro), as carretilhas de cada rua e as do XPT, com os pacotes andando.
'use strict';
V3.modulo('esteira', V3 => {
  const {px, pz, M, RUAS, mtx, semente} = V3;
  const AZUL = '#0f1a6b', AZUL2 = '#182684', o = V3.obra('esteira', M.tinta), mt = V3.obra('esteira-m', M.metal);
  const rolo = V3.lote('rolete', V3.torno([[0, -0.5], [0.82, -0.5], [1, -0.493], [1, 0.493], [0.82, 0.5], [0, 0.5]], V3.fraco ? 8 : 12), V3.mat('#b9bfc8', {roughness: 0.27, metalness: 0.85, envMapIntensity: 1.15}), {sombra: false, longe: V3.torno([[1, -0.5], [1, 0.5]], V3.fraco ? 7 : 9)});
  const ALT = 1.95;                                                   // altura da correia: 78 cm
  // mesa de roletes entre (x0, z0) e (x1, z1); eixo: por onde o pacote anda
  function roletes(x0, z0, x1, z1, y, eixo, passo = 0.36, r = 0.105) {
    const L = eixo === 'x' ? x1 - x0 : z1 - z0, w = eixo === 'x' ? z1 - z0 : x1 - x0, n = Math.floor(L / passo);
    for (let i = 0; i < n; i++) { const d = (i + 0.5) * L / n; if (eixo === 'x') rolo.add(mtx(x0 + d, y - r, (z0 + z1) / 2, 0, r, w, r, Math.PI / 2)); else rolo.add(mtx((x0 + x1) / 2, y - r, z0 + d, 0, r, w, r, 0, Math.PI / 2)); }
  }
  const pe = (x, z, h, w = 0.13) => {                                    // pé de perfil, com parafuso de nivelar e sapata
    o.cubo('#262b36', x, h / 2 + 0.07, z, w, h - 0.14, w, {b: 0.022}); o.cil('#9aa1ab', x, 0.1, z, w * 0.22, 0.16, {seg: 8}); o.laje('#14171d', x, 0.03, z, w * 2.3, 0.05, w * 2.3, {rc: w * 0.5, b: 0.018, nc: 3});
  };
  const parafuso = (x, y, z, eixo) => o.cil('#aab0ba', x, y, z, 0.03, 0.028, {eixo, seg: 6, b: 0.007});

  // ---------- esteira central ----------
  const EX = px(1496.5), LC = px(1515) - px(1478), Z0 = pz(250), Z1 = pz(1292), LB = LC - 0.34;
  V3.esteiraCentral = {x: EX, z0: Z0, z1: Z1, alt: ALT, larg: LB, ritmo: 1};      // ritmo: 0 = parada, 1 = normal (uma cena pode parar a esteira)
  for (const sg of [-1, 1]) {                                          // laterais: viga dobrada, guia de cima, aba de baixo, emendas parafusadas
    const x = EX + sg * (LC / 2 - 0.08), zc = (Z0 + Z1) / 2, C = Z1 - Z0; o.cubo(AZUL, x, ALT - 0.2, zc, 0.13, 0.6, C, {b: 0.035}); o.cubo(AZUL2, x, ALT + 0.12, zc, 0.22, 0.07, C + 0.04, {b: 0.032}); o.cubo(AZUL2, x + sg * 0.04, ALT - 0.48, zc, 0.2, 0.06, C, {b: 0.025});
    for (let z = Z0 + 3.2; z < Z1 - 1; z += 6.15) { o.cubo(AZUL2, x + sg * 0.072, ALT - 0.2, z, 0.03, 0.42, 0.5, {b: 0.012}); for (const a of [-0.16, 0.16]) for (const b of [-0.12, 0.12]) parafuso(x + sg * 0.092, ALT - 0.2 + b, z + a, 'x'); }
    for (let z = Z0 + 0.5; z < Z1; z += 1.025) parafuso(x + sg * 0.068, ALT - 0.34, z, 'x');
  }
  o.cubo('#0c0e14', EX, ALT - 0.42, (Z0 + Z1) / 2, LB, 0.06, Z1 - Z0);
  for (let z = Z0 + 1.2; z < Z1 - 0.4; z += 4.1) { for (const sg of [-1, 1]) { pe(EX + sg * (LC / 2 - 0.1), z, ALT - 0.48); o.tubo('#262b36', [EX + sg * (LC / 2 - 0.12), 0.5, z], [EX + sg * (LC / 2 - 0.12), ALT - 0.55, z + 0.62], 0.03, 6); } o.cubo('#262b36', EX, 0.55, z, LC - 0.2, 0.1, 0.1, {b: 0.02}); }
  mt.cil('#8b929d', EX, ALT - 0.17, Z0 + 0.1, 0.155, LB, {eixo: 'x', seg: 18}); mt.cil('#8b929d', EX, ALT - 0.17, Z1 - 0.1, 0.155, LB, {eixo: 'x', seg: 18});
  o.em(EX + LC / 2 + 0.42, ALT - 0.55, Z0 + 1.2, 0, () => {              // motorredutor, fora do caminho das gaiolas atrás da Rua 1: caixa de engrenagens, motor com aletas, tampa do ventilador
    o.cubo('#2c3242', 0, 0, 0, 0.56, 0.6, 0.8, {b: 0.1}); o.cil('#3a4154', -0.3, 0, 0, 0.2, 0.18, {eixo: 'x', seg: 18}); o.cil('#39404f', 0, 0, 0.86, 0.27, 0.96, {eixo: 'z', seg: 20}); for (let i = 0; i < 9; i++) o.cil('#454d5e', 0, 0, 0.5 + i * 0.09, 0.315, 0.032, {eixo: 'z', seg: 20, b: 0.01}); o.cil('#232834', 0, 0, 1.38, 0.3, 0.16, {eixo: 'z', seg: 20, b: 0.05}); o.cubo('#2c3242', 0.1, 0.32, 0.8, 0.3, 0.16, 0.34, {b: 0.04}); o.dobrado('#14161b', [[0.1, 0.4, 0.8], [0.1, 0.62, 0.8], [-0.34, 0.62, 0.8], [-0.34, 0.2, 0.8]], 0.026, {raio: 0.12, seg: 6});
  });
  const texCorreia = V3.tela(256, 512, (g, w, h) => {                     // borracha com relevo fino, marca de uso no meio, poeira nas bordas e a emenda
    g.fillStyle = '#191d26'; g.fillRect(0, 0, w, h); const r = semente(4), q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(0,0,0,.4)'); q.addColorStop(0.16, 'rgba(120,126,140,.08)'); q.addColorStop(0.5, 'rgba(150,156,170,.13)'); q.addColorStop(0.84, 'rgba(120,126,140,.08)'); q.addColorStop(1, 'rgba(0,0,0,.4)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = (y / 8 % 2) * 4; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x, y, 4, 2); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 2, 4, 2); }
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? `rgba(210,190,160,${r() * 0.09})` : 'rgba(0,0,0,.16)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 9); } g.fillStyle = 'rgba(190,196,208,.22)'; for (let x = 6; x < w - 8; x += 12) g.fillRect(x, 236, 6, 12);
  }, {repete: true});
  const correia = (() => {                                            // a correia faz a volta nos tambores das pontas
    const R = 0.17, pts = [[ALT - 2 * R, Z0 + 0.5, -1, 0]], volta = (zc, a0, a1) => { for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; pts.push([ALT - R + Math.sin(a) * R, zc + Math.cos(a) * R, Math.sin(a), Math.cos(a)]); } }; volta(Z0 + 0.1, Math.PI * 1.5, Math.PI / 2); volta(Z1 - 0.1, Math.PI / 2, -Math.PI / 2); pts.push([ALT - 2 * R, Z1 - 0.5, -1, 0]);
    const pos = [], nor = [], uv = [], ind = []; let c = 0; pts.forEach(([y, z, ny, nz], i) => { if (i) c += Math.hypot(y - pts[i - 1][0], z - pts[i - 1][1]); for (const s of [-1, 1]) { pos.push(EX + s * LB / 2, y, z); nor.push(0, ny, nz); uv.push((s + 1) / 2, -c / 2.6); } if (i) { const a = i * 2; ind.push(a - 2, a, a - 1, a - 1, a, a + 1); } });
    const m = new THREE.Mesh(V3.malha(pos, nor, ind, uv), V3.mat('#ffffff', {map: texCorreia, roughness: 0.62, envMapIntensity: 0.6})); m.receiveShadow = true; V3.cena.add(m); return m;
  })();
  // ESTEIRA escrito três vezes, como no desenho (numa régua fina por cima da correia)
  for (const y of [492, 750.5, 1009]) V3.letreiro(4.3, 1.0, (g, W, H, u) => V3.escrever(g, 'ESTEIRA', W / 2, H / 2, 0.78 * u, '#f0c92f', {cabe: W * 0.98, esp: 0.02}), {x: EX, y: ALT + 0.016, z: pz(y), ry: Math.PI / 2, deitado: true, nitido: 1.3});

  // ---------- mesa de roletes de cima, onde a bancada abastece ----------
  { const x0 = px(1457), x1 = px(1536), z0 = pz(193), z1 = pz(251), y = ALT + 0.1;
    roletes(x0 + 0.18, z0 + 0.2, x1 - 0.18, z1, y, 'z', 0.34);
    for (const x of [x0 + 0.08, x1 - 0.08]) { o.cubo(AZUL, x, y - 0.1, (z0 + z1) / 2, 0.2, 0.62, z1 - z0, {b: 0.05}); o.cubo(AZUL2, x, y + 0.2, (z0 + z1) / 2, 0.24, 0.05, z1 - z0 + 0.04, {b: 0.022}); for (let z = z0 + 0.4; z < z1; z += 0.7) parafuso(x + (x < EX ? -0.105 : 0.105), y - 0.2, z, 'x'); } o.cubo(AZUL, (x0 + x1) / 2, y - 0.1, z0 + 0.08, x1 - x0, 0.62, 0.2, {b: 0.05}); o.cubo(AZUL2, (x0 + x1) / 2, y + 0.2, z0 + 0.08, x1 - x0 + 0.04, 0.05, 0.24, {b: 0.022});
    for (const x of [x0 + 0.12, x1 - 0.12]) for (const z of [z0 + 0.3, z1 - 0.2]) pe(x, z, y - 0.4, 0.15); o.cubo('#0c0e14', (x0 + x1) / 2, y - 0.4, (z0 + z1) / 2, x1 - x0 - 0.3, 0.05, z1 - z0 - 0.2); }
  // ---------- mesa de roletes de baixo (goleiro) ----------
  const mesa = {x0: px(1450), x1: px(1541), z0: pz(1290), z1: pz(1369), y: ALT - 0.06};
  { const {x0, x1, z0, z1, y} = mesa; roletes(x0 + 0.34, z0 + 0.34, x1 - 0.34, z1 - 0.34, y, 'z', 0.32, 0.12);
    for (const x of [x0 + 0.17, x1 - 0.17]) { o.cubo(AZUL, x, y - 0.08, (z0 + z1) / 2, 0.36, 0.56, z1 - z0, {b: 0.07}); for (let z = z0 + 0.5; z < z1; z += 0.8) parafuso(x + (x < EX ? -0.185 : 0.185), y - 0.16, z, 'x'); } for (const z of [z0 + 0.17, z1 - 0.17]) { o.cubo(AZUL, (x0 + x1) / 2, y - 0.08, z, x1 - x0, 0.56, 0.36, {b: 0.07}); for (let x = x0 + 0.5; x < x1; x += 0.8) parafuso(x, y - 0.16, z + (z < z0 + 1 ? -0.185 : 0.185), 'z'); }
    for (const x of [x0 + 0.2, x1 - 0.2]) for (const z of [z0 + 0.3, z1 - 0.3]) pe(x, z, y - 0.3, 0.17); o.cubo('#0c0e14', (x0 + x1) / 2, y - 0.38, (z0 + z1) / 2, x1 - x0 - 0.4, 0.05, z1 - z0 - 0.4); }

  // ---------- carretilhas (roletes) de cada rua e do XPT ----------
  const carretilha = (x0, x1, zc, larg, y, pes, r) => {
    roletes(x0 + 0.05, zc - larg / 2 + 0.1, x1 - 0.05, zc + larg / 2 - 0.1, y, 'x', r ? 0.3 : 0.27, r || 0.088);
    for (const sg of [-1, 1]) { const z = zc + sg * larg / 2; o.cubo(AZUL, (x0 + x1) / 2, y - 0.07, z, x1 - x0, 0.32, 0.09, {b: 0.026}); o.cubo(AZUL2, (x0 + x1) / 2, y + 0.095, z, x1 - x0 + 0.03, 0.045, 0.15, {b: 0.02}); o.cubo(AZUL2, (x0 + x1) / 2, y - 0.225, z + sg * 0.02, x1 - x0, 0.035, 0.13, {b: 0.015}); if (sg > 0) for (let x = x0 + 0.3; x < x1; x += 0.81) parafuso(x, y - 0.1, z + 0.05, 'z'); }
    for (const x of pes) { for (const sg of [-1, 1]) pe(x, zc + sg * (larg / 2 - 0.04), y - 0.2, 0.1); o.cubo('#262b36', x, y - 0.32, zc, 0.09, 0.09, larg, {b: 0.02}); o.cubo('#262b36', x, 0.42, zc, 0.07, 0.07, larg, {b: 0.018}); }
  };
  V3.CARRETILHA = {larg: 0.92, y: ALT - 0.55};
  for (const r of RUAS) {
    const B = r.lado === 'B', x0 = px(B ? 1250.5 : 1515), x1 = px(B ? 1478 : 1739.5);
    r.trilho = {x0, x1, z: r.zc, y: V3.CARRETILHA.y};
    carretilha(x0, x1, r.zc, V3.CARRETILHA.larg, V3.CARRETILHA.y, (B ? [1253, 1327, 1401, 1474] : [1519, 1589, 1663, 1737]).map(px));
  }
  const zx = pz(1330), LX = 1.5, YX = ALT - 0.12;
  V3.XPT = {z: zx, y: YX, x0: px(1190), x1: px(1802), larg: LX};
  carretilha(px(1190), px(1450), zx, LX, YX, [1194, 1278, 1361, 1445].map(px), 0.11); carretilha(px(1541), px(1802), zx, LX, YX, [1546, 1629, 1713, 1797].map(px), 0.11);
  for (const x of [1189.5, 1802.5]) { o.laje('#eab90e', px(x), YX + 0.1, zx, 0.72, 0.16, LX + 0.5, {rz: Math.PI / 2, rc: 0.12, b: 0.05}); for (const sg of [-1, 1]) o.cil('#23262d', px(x) + (x < 1500 ? 0.1 : -0.1), YX + 0.1, zx + sg * 0.42, 0.11, 0.14, {eixo: 'x', seg: 14}); }
  for (const [a, b] of [[1190, 1450], [1541, 1802]]) for (const sg of [-1, 1]) o.cubo('#c9a13a', (px(a) + px(b)) / 2, YX + 0.135, zx + sg * (LX / 2 + 0.02), px(b) - px(a), 0.03, 0.06, {b: 0.012});

  // ---------- pacotes ----------
  // Parados: um na ponta de cada carretilha, esperando ir para a gaiola, os do XPT, os da mesa de cima e os do goleiro.
  const rP = semente(5), parado = (x, y, z, k = 1, tipo) => V3.caixa(x, y, z, (0.62 + rP() * 0.2) * k, (0.5 + rP() * 0.14) * k, (0.55 + rP() * 0.15) * k, {ry: (rP() - 0.5) * 0.3, tipo, r: rP});
  for (const r of RUAS) parado(r.lado === 'B' ? r.trilho.x0 + 0.62 : r.trilho.x1 - 0.62, r.trilho.y, r.zc);
  for (const [x, t] of [[1231, 'parda'], [1309, 'parda'], [1427, 'branca'], [1601, 'parda'], [1707, 'vermelha']]) parado(px(x), YX, zx, 1.25, t);
  for (const [x, y, t] of [[1469, 1315, 'parda'], [1510, 1354, 'vermelha']]) parado(px(x), mesa.y, pz(y), 1.3, t);
  // os que esperam em cima da mesa da bancada: [x, z, tipo, largura, altura, fundo, giro]. Ficam ali até uma cena mandar descer (V3.esteiraCentral.solto)
  const NA_MESA = [[0.84, 0.74, 'parda', 0.78, 0.6, 0.66, 0.06], [1.62, 1.74, 'branca', 0.8, 0.56, 0.66, -0.12], [2.56, 2.3, 'parda', 0.78, 0.66, 0.7, 0.1]].map(([x, z, t, w, h, p, ry]) => ({x: px(1457) + x, y: ALT + 0.1 + h / 2, z: pz(193) + z, ry, w, h, p, pele: V3.pele(t, rP)}));
  NA_MESA.push({x: px(1457) + 2.5, y: ALT + 0.1 + 0.22, z: pz(193) + 0.98, ry: 0.1 + V3.meiaVolta(), w: 0.84, h: 0.44, p: 0.62, saco: true});

  // Andando: descem pela correia; quase todos entram na carretilha de uma rua (à esquerda no Lado B, à direita no A),
  // correm até a ponta e somem no estágio; os outros seguem até o goleiro.
  const NA = V3.fraco ? 26 : 38, N = NA + 6, im = V3.instanciar(V3.geoCaixa, V3.M.caixa, N, true), sacos = V3.instanciar(V3.geoSaco, V3.M.saco, N), pac = [];      // os 6 últimos lugares são dos volumes soltos
  im.castShadow = sacos.castShadow = false; im.name = sacos.name = 'volumes'; V3.cena.add(im, sacos); V3.porLonge(sacos, V3.geoSaco, V3.geoSacoErmo, [EX, Z0, EX, Z1]); const so = V3.fraco ? null : V3.instanciar(V3.geo.cub, new THREE.MeshBasicMaterial(), N); if (so) { V3.silhueta(so); so.layers.set(1); V3.vivo(marca => { for (const p of pac) if (p.onde) marca(p.onde.x, p.onde.y, p.onde.z, 0.9); }); }
  const blob = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#05070d', transparent: true, opacity: V3.fraco ? 0.34 : 0.16, depthWrite: false}), N); blob.frustumCulled = false; blob.renderOrder = 2; V3.cena.add(blob);
  const VEL = 2.6, COMP = Z1 - Z0, sorte = semente(99);
  function novo(p, d) {
    p.d = d; p.saco = sorte() < 0.13; p.w = 0.55 + sorte() * 0.32; p.h = 0.3 + sorte() * 0.34; p.p = 0.5 + sorte() * 0.36; p.dx = (sorte() - 0.5) * 0.3; p.ry = (sorte() - 0.5) * 0.4;
    p.rua = sorte() < 0.86 ? RUAS[Math.floor(sorte() * 14)] : null; p.pele = V3.pele(sorte() < 0.16 ? 'branca' : 'parda', sorte);
  }
  for (let i = 0; i < NA; i++) { const p = {i}; pac.push(p); novo(p, -i * (COMP + 8) / NA + COMP); }
  const ZR = V3.ZERO, suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }, entre = (a, b, k) => a + (b - a) * k, E = V3.esteiraCentral, soltos = []; let fechada = false;
  /** Entra de novo, atrás do último da fila. A distância é a que deixa um volume virar para a rua dele sem encostar no de trás. */
  const naFila = p => { novo(p, 0); p.d = pac.reduce((d, q) => (q === p || q.solto ? d : Math.min(d, q.d - (q.p + p.p) / 2 - (q.w + p.w) / 4)), 0) - 0.1 - sorte() * 0.3; };
  /**
   * Um volume solto: fica onde x, y, z (o meio dele) e ry disserem, e quem o segura muda esses números. o: {x, y, z, ry, w, h, p (o fundo), pele, saco}.
   * desce(): rola pela mesa, um atrás do outro, entra na correia e vai embora com os outros. volta(seg): de novo no lugar de sempre.
   */
  E.solto = o => {
    const p = Object.assign({solto: true, i: NA + soltos.length, k: 1, d: null, de: null, vel: 0, dx: 0, rua: null, casa: {x: o.x, y: o.y, z: o.z, ry: o.ry}}, o); pac.push(p); soltos.push(p);
    p.desce = () => { p.de = {x: p.x, y: p.y, z: p.z, ry: p.ry}; p.vel = 0; p.dx = (sorte() - 0.5) * 0.16; p.rua = RUAS[Math.floor(sorte() * RUAS.length)]; };
    p.volta = (seg = 0) => { Object.assign(p, p.casa, {d: null, de: null}); p.k = seg ? 0 : 1; p.cresce = seg ? 1 / seg : 0; }; return p;
  };
  E.mesa = NA_MESA.map(E.solto);
  /** true: a bancada parou, e nenhum volume novo entra na correia. false: volta a entrar. */
  E.fechar = v => { fechada = v; };
  function rolar(p, dt, passo) {                                       // na mesa de roletes: pega velocidade, guarda distância de quem vai na frente e se ajeita no meio da correia
    const c = p.de, frente = soltos.reduce((z, q) => (q !== p && q.k && !(q.naMao && !q.de && q.d === null) && (q.z > p.z || (q.z === p.z && q.i < p.i)) ? Math.min(z, q.z - (q.p + p.p) / 2 - 0.05) : z), 1e9);
    p.vel = Math.min(VEL, p.vel + dt * 4); const z = Math.max(p.z, Math.min(p.z + p.vel * passo, frente)); if (z - p.z < p.vel * passo * 0.5) p.vel *= 0.8; p.z = z; const k = suave((z - c.z) / (Z0 - c.z)); p.x = entre(c.x, EX + p.dx, k); p.ry = c.ry * (1 - k); p.y = entre(c.y, ALT + p.h / 2 + 0.01, suave((z - Z0 + 0.4) / 0.4));
    if (z >= Z0) { p.d = z - Z0; p.de = null; p.ry = 0; }
  }
  const lugar = p => { const q = p.onde; return mtx(q.x, q.y - p.h * (1 - q.k) / 2, q.z, q.ry, p.w * q.k, p.h * q.k, p.p * q.k); };
  function por(p) {
    const y = ALT + (p.h / 2) + 0.01; let x = EX + p.dx, z = Z0 + p.d, yy = y, k = 1, ry = p.ry;
    if (p.d < 0) return null;
    if (!p.solto) k = Math.min(1, p.d / 0.7 + 0.15);
    if (p.rua) {
      const t = p.rua.trilho, dv = t.z - Z0, sg = p.rua.lado === 'B' ? -1 : 1;
      if (p.d > dv) { const f = p.d - dv, a = f < 0.55 ? 2 * f : f + 0.55, q = Math.min(1, a / 1.1); x = EX + p.dx * (1 - q) + sg * a; z = t.z; yy = y + (t.y - ALT) * Math.min(1, Math.max(0, (a - 0.5) / 0.6)); const lim = Math.abs((sg < 0 ? t.x0 : t.x1) - EX) - 1; if (a > lim) return null; k = Math.min(1, (lim - a) / 0.6); }
    } else if (p.d > COMP - 0.2) { const a = p.d - COMP + 0.2; if (a > 2.6) return null; yy = y - 0.05; k = Math.min(1, (2.6 - a) / 0.7); }
    return {x, y: yy, z, k, ry};
  }
  let feito = false, mexeu = true, olhou = -1;
  V3.animar(dt => {
    if (V3.calmo && feito) return; feito = mexeu = true; im.count = sacos.count = N; im.visible = sacos.visible = true;
    const v = V3.calmo ? 0 : VEL * V3.esteiraCentral.ritmo * dt; texCorreia.offset.y = (texCorreia.offset.y + v / 2.6) % 1;
    for (const p of pac) {
      let q; if (p.solto && p.d === null) { if (p.cresce && (p.k = Math.min(1, p.k + dt * p.cresce)) === 1) p.cresce = 0; if (p.de) rolar(p, dt, v / VEL); q = p.k ? p : null; }
      else if (p.solto) { if (p.k) { p.d += v; if ((q = por(p))) Object.assign(p, {x: q.x, y: q.y, z: q.z}); else p.k = 0; } }      // saiu da esteira: não aparece mais, até a volta()
      else { if (p.d >= 0 || !fechada) p.d += v; q = por(p); if (!q && p.d > 0) { naFila(p); q = null; } }
      p.onde = q || null; const m = q ? lugar(p) : ZR; im.setMatrixAt(p.i, p.saco ? ZR : m); sacos.setMatrixAt(p.i, p.saco ? m : ZR); if (so) so.setMatrixAt(p.i, m);
    }
    if (so) { so.instanceMatrix.needsUpdate = true; V3.sombraViva(); }
  });
  // Na hora de desenhar, só os volumes que a câmera vê, um atrás do outro na lista. Cada um leva junto a pintura e o tom dele.
  V3.aoDesenhar(() => {
    if (!mexeu && olhou === V3.olhou) return; mexeu = false; olhou = V3.olhou; const pele = im.geometry.attributes.pele; let a = 0, b = 0, c = 0;
    for (const p of pac) {
      const q = p.onde; if (!q || !V3.naVista(q.x, q.y, q.z, 0.75, true)) continue; if (p.saco) sacos.setMatrixAt(b++, lugar(p)); else { im.setMatrixAt(a, lugar(p)); pele.setXYZW(a++, p.pele ? p.pele[0] : 0, p.pele ? p.pele[1] : 0, V3.sorte(p.i * 2 + 1), V3.sorte(p.i * 2 + 2)); }
      if (!p.solto || p.de || p.d !== null || (V3.fraco && !p.naMao)) blob.setMatrixAt(c++, mtx(q.x + 0.05, q.y - p.h / 2 + 0.012, q.z - 0.03, q.ry, p.w * 1.18 * q.k, 1, p.p * 1.18 * q.k));
    }
    for (const [o, n] of [[im, a], [sacos, b], [blob, c]]) { o.count = n; o.visible = n > 0; o.instanceMatrix.updateRange.count = n * 16; o.instanceMatrix.needsUpdate = n > 0; } pele.needsUpdate = a > 0;
  });
}, 30);
