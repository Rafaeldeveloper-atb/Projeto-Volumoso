// Galpão 3D do volumoso · CHÃO: a pintura do piso inteiro, igual à planta, desenhada num canvas grande e posta num plano.
// Concreto polido com manchas e juntas, corredores de expedição, setas, faixa de pedestres, ilhotas, áreas de sombra,
// quadros do descarte, zebrados e a entrada de veículos. Os textos e as placas ficam nos letreiros (nítidos de perto).
// Medidas tiradas do desenho em 2324 x 1584: x(…) e y(…) levam para o canvas.
'use strict';
V3.modulo('chao', V3 => {
  const {W, D, semente, RUAS, px, pz, M} = V3;
  const L = V3.fraco || V3.cfg.rapido ? 2048 : 4096, A = Math.round(L * D / W), s = L / 2324;
  const x = v => v * s, y = v => v / 1584 * A;
  const rnd = semente(11);
  // ---------- pintura ----------
  const pintura = V3.tela(L, A, g => {
    const R = (x0, y0, x1, y1, cor) => { g.fillStyle = cor; g.fillRect(x(x0), y(y0), x(x1) - x(x0), y(y1) - y(y0)); };
    const Q = (x0, y0, x1, y1, cor, esp) => { g.strokeStyle = cor; g.lineWidth = esp * s; g.strokeRect(x(x0), y(y0), x(x1) - x(x0), y(y1) - y(y0)); };
    const linha = (x0, y0, x1, y1, cor, esp) => { g.strokeStyle = cor; g.lineWidth = esp * s; g.beginPath(); g.moveTo(x(x0), y(y0)); g.lineTo(x(x1), y(y1)); g.stroke(); };
    const zebra = (x0, y0, x1, y1, passo = 7) => {                               // faixa amarela e preta
      g.save(); g.beginPath(); g.rect(x(x0), y(y0), x(x1) - x(x0), y(y1) - y(y0)); g.clip(); g.fillStyle = '#eec023'; g.fillRect(x(x0), y(y0), x(x1) - x(x0), y(y1) - y(y0)); g.fillStyle = '#16181c';
      const larg = x(x1) - x(x0), alto = y(y1) - y(y0), p = passo * s, n = larg + alto;
      for (let k = -alto; k < n; k += p * 2) { g.beginPath(); g.moveTo(x(x0) + k, y(y1)); g.lineTo(x(x0) + k + p, y(y1)); g.lineTo(x(x0) + k + p + alto, y(y0)); g.lineTo(x(x0) + k + alto, y(y0)); g.closePath(); g.fill(); }
      g.restore();
    };
    const manchas = (n, x0, y0, x1, y1, forte = 1) => {
      for (let i = 0; i < n; i++) {
        const cx = x(x0 + rnd() * (x1 - x0)), cy = y(y0 + rnd() * (y1 - y0)), r = (14 + rnd() * 74) * s, claro = rnd() < 0.42, a = (0.02 + rnd() * 0.045) * forte;
        g.save(); g.translate(cx, cy); g.rotate(rnd() * 3); g.scale(1, 0.35 + rnd() * 0.5);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, claro ? `rgba(255,255,255,${a * 1.7})` : `rgba(62,70,86,${a})`); q.addColorStop(0.55, claro ? `rgba(255,255,255,${a})` : `rgba(62,70,86,${a * 0.6})`); q.addColorStop(1, 'rgba(120,120,130,0)');
        g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
      }
    };
    const seta = (cx, cy, dir, comp, cor = '#f0d62c', k = 1) => {                // ponta em (cx, cy); dir: e(squerda), c(ima)
      g.save(); g.translate(x(cx), y(cy)); if (dir === 'c') g.rotate(Math.PI / 2); g.fillStyle = cor; g.beginPath();
      const u = s * k; g.moveTo(0, 0); g.lineTo(46 * u, -13 * u); g.lineTo(46 * u, -4.6 * u); g.lineTo(comp * s, -4.6 * u); g.lineTo(comp * s, 4.6 * u); g.lineTo(46 * u, 4.6 * u); g.lineTo(46 * u, 13 * u); g.closePath(); g.fill(); g.restore();
    };

    // concreto polido
    R(0, 0, 2324, 1584, '#dcdce0'); manchas(520, 0, 0, 2324, 1584, 1.25);
    for (const lado of [[862, 1478], [1515, 2127]]) for (let i = 0; i < 7; i++) R(lado[0], 331 + 129.15 * i, lado[1], 447 + 129.15 * i, 'rgba(232,232,234,.75)');
    R(862, 1236, 2127, 1465, 'rgba(232,232,234,.7)');
    manchas(200, 600, 300, 2300, 1460, 0.75);
    const grao = Math.round(L * A / 60);
    for (let i = 0; i < grao; i++) { g.fillStyle = rnd() < 0.55 ? 'rgba(48,54,66,.045)' : 'rgba(255,255,255,.07)'; const q = 1 + rnd() * 1.6; g.fillRect(rnd() * L, rnd() * A, q, q); }
    for (let i = 0; i < 34; i++) {                                                // riscos finos do trabalho do dia a dia
      g.strokeStyle = `rgba(80,86,98,${0.03 + rnd() * 0.05})`; g.lineWidth = (0.4 + rnd()) * s; const cx = rnd() * L, cy = rnd() * A; g.beginPath(); g.moveTo(cx, cy); g.bezierCurveTo(cx + (rnd() - 0.5) * 160 * s, cy + (rnd() - 0.5) * 60 * s, cx + (rnd() - 0.5) * 260 * s, cy + (rnd() - 0.5) * 120 * s, cx + (rnd() - 0.5) * 380 * s, cy + (rnd() - 0.5) * 160 * s); g.stroke();
    }
    for (let v = 213; v < 2324; v += 206) { linha(v, 107, v, 1584, 'rgba(120,126,140,.32)', 0.9); linha(v + 1.1, 107, v + 1.1, 1584, 'rgba(255,255,255,.4)', 0.8); }
    for (let v = 314; v < 1584; v += 188) { linha(34, v, 2290, v, 'rgba(120,126,140,.3)', 0.9); linha(34, v + 1.1, 2290, v + 1.1, 'rgba(255,255,255,.38)', 0.8); }

    // entrada de veículos: asfalto, faixas e a seta da curva
    R(34, 0, 565, 268, '#4f5460'); g.save(); g.beginPath(); g.rect(x(34), 0, x(531), y(268)); g.clip(); manchas(60, 34, 0, 565, 268, 0.8);
    for (let i = 0, n = L * 8; i < n; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.1)'; g.fillRect(x(34 + rnd() * 531), y(rnd() * 268), 1.6, 1.6); }
    for (const v of [205, 279]) { const q = g.createLinearGradient(x(v - 9), 0, x(v + 9), 0); q.addColorStop(0, 'rgba(10,12,16,0)'); q.addColorStop(0.5, 'rgba(10,12,16,.16)'); q.addColorStop(1, 'rgba(10,12,16,0)'); g.fillStyle = q; g.fillRect(x(v - 9), 0, x(18), y(170)); }
    g.restore();
    R(97, 98, 376, 107, '#e8e7e3'); R(45, 264.5, 549, 267.5, '#e8e7e3');
    g.fillStyle = '#e8e7e3'; g.beginPath(); g.moveTo(x(248), y(181)); g.lineTo(x(297), y(150)); g.lineTo(x(297), y(172)); g.lineTo(x(364), y(172)); g.lineTo(x(364), y(121)); g.lineTo(x(381.5), y(121)); g.lineTo(x(381.5), y(183)); g.quadraticCurveTo(x(381), y(190), x(373), y(190)); g.lineTo(x(297), y(190)); g.lineTo(x(297), y(212)); g.closePath(); g.fill();

    // caminho do flow, descarte, área PS
    for (const [a, b] of [[843, 1293], [1687, 2291]]) { R(a, 214, b, 255, '#9aa0ae'); g.save(); g.beginPath(); g.rect(x(a), y(214), x(b - a), y(41)); g.clip(); manchas(14, a, 214, b, 255, 1.6); g.restore(); Q(a, 214, b, 255, '#d9b23c', 1.6); }
    seta(1749, 235, 'e', 64); seta(2107, 235, 'e', 143);
    [['#d01a20', 1067], ['#1a63cf', 1158.7], ['#0f9148', 1250], ['#ee8d14', 1341]].forEach(([c, a]) => Q(a + 1.6, 113, a + 86.5, 178, c, 3.4));
    zebra(587, 120, 592.5, 255.5, 3.4); zebra(815, 120, 820.5, 255.5, 3.4); zebra(587, 251, 820.5, 256, 3.4);

    // corredores de expedição, setas e travessia
    const corredor = (x0, y0, x1, y1) => { R(x0, y0, x1, y1, '#8b94a1'); g.save(); g.beginPath(); g.rect(x(x0), y(y0), x(x1 - x0), y(y1) - y(y0)); g.clip(); manchas(46, x0, y0, x1, y1, 1.5); g.restore(); };
    corredor(765, 322, 862, 1467); corredor(2127, 322, 2224, 1467); corredor(34, 1467, 2290, 1525);
    for (const a of [765, 862, 2127, 2224]) linha(a, 322, a, 1467, '#e3b63a', 2.2);
    for (const [a, b] of [[34, 765], [862, 2127], [2224, 2290]]) linha(a, 1467, b, 1467, '#e3b63a', 2.2);
    linha(34, 1525.5, 2290, 1525.5, '#e3b63a', 2);
    for (const [a, b] of [[765, 862], [2127, 2224]]) for (const q of [[34, 1467, 2290, 1467]]) { const m = (a + b) / 2, tr = g.createLinearGradient(x(a), 0, x(b), 0); tr.addColorStop(0, 'rgba(30,34,44,0)'); tr.addColorStop(0.25, 'rgba(30,34,44,.07)'); tr.addColorStop(0.42, 'rgba(30,34,44,0)'); tr.addColorStop(0.58, 'rgba(30,34,44,0)'); tr.addColorStop(0.75, 'rgba(30,34,44,.07)'); tr.addColorStop(1, 'rgba(30,34,44,0)'); g.fillStyle = tr; g.fillRect(x(a), y(330), x(b - a), y(1130)); }
    for (const [cx, cy] of [[813, 489], [813, 1227], [813, 1374], [2175.5, 489], [2175.5, 1374]]) seta(cx, cy, 'c', 71, '#f0d62c', 0.86);
    for (const cx of [365, 1629, 1839, 2050]) seta(cx, 1496, 'e', 97);
    for (const cy of [1471, 1491, 1511]) R(1511, cy, 1584, cy + 10, '#f1efe9');

    // área segura para pedestres
    R(34, 1535, 2290, 1567, '#cde7d1'); zebra(31, 1530.5, 2292, 1535, 3); zebra(31, 1567, 2292, 1571.5, 3);
    for (const cx of [130, 432, 735, 1640, 1942, 2244]) {
      g.save(); g.translate(x(cx), y(1551)); g.scale(s * 0.97, s * 0.97); g.fillStyle = g.strokeStyle = '#08723e'; g.lineCap = g.lineJoin = 'round';
      g.beginPath(); g.arc(1.5, -12.6, 4, 0, 7); g.fill();
      g.lineWidth = 6.4; g.beginPath(); g.moveTo(0.4, -5); g.lineTo(-1.2, 3); g.stroke();
      g.lineWidth = 3.4; g.beginPath(); g.moveTo(-1.6, -5.6); g.lineTo(-6.6, 0.4); g.moveTo(2.2, -5); g.lineTo(6.4, -0.6); g.lineTo(9.4, 1.4); g.stroke();
      g.lineWidth = 4.2; g.beginPath(); g.moveTo(-1.4, 4); g.lineTo(-3.4, 9.4); g.lineTo(-8, 14.4); g.moveTo(-0.6, 4); g.lineTo(3.6, 8.6); g.lineTo(5.4, 14.6); g.stroke(); g.restore();
    }

    // áreas de sombra
    R(622, 321, 757, 1230, 'rgba(234,232,233,.85)'); Q(622, 321, 757, 1230, '#e6c473', 1.8);
    R(2226, 322, 2284, 1465, 'rgba(234,232,233,.6)');

    // ruas: ilhotas amarelas e a linha tracejada que separa uma rua da outra
    for (const r of RUAS) {
      const x0 = r.lado === 'B' ? 967 : 1750, y0 = r.y + 26.5;
      for (let i = 0; i < 5; i++) { const a = x0 + i * 56.9; R(a, y0, a + 46, y0 + 10.4, '#dfb20c'); R(a + 4.3, y0 + 0.8, a + 41.7, y0 + 9.6, '#f3d96f'); }
    }
    g.setLineDash([12 * s, 7 * s]);
    for (let i = 0; i < 7; i++) { const v = 444.4 + 129.15 * i; linha(866, v, 1475, v, 'rgba(45,50,119,.78)', 2.4); linha(1517, v, 2123, v, 'rgba(45,50,119,.78)', 2.4); }
    g.setLineDash([]);

    // reprocesso, passagem do goleiro e a base do PS
    R(1355, 1421, 1477, 1465, 'rgba(247,222,190,.85)'); g.lineCap = 'round'; g.setLineDash([13 * s, 9 * s]); Q(1355, 1421, 1477, 1470, '#ee8d14', 3.6);
    g.strokeStyle = '#efc024'; g.lineWidth = 3 * s; V3.caixaR(g, x(1455), y(1394.5), x(80), y(23), 8 * s); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';

    // sombra suave de contato junto das paredes
    const canto = (x0, y0, x1, y1, h) => { const q = h ? g.createLinearGradient(x(x0), 0, x(x1), 0) : g.createLinearGradient(0, y(y0), 0, y(y1)); q.addColorStop(0, 'rgba(24,28,40,.34)'); q.addColorStop(0.35, 'rgba(24,28,40,.12)'); q.addColorStop(1, 'rgba(24,28,40,0)'); g.fillStyle = q; g.fillRect(Math.min(x(x0), x(x1)), y(y0), Math.abs(x(x1) - x(x0)), y(y1) - y(y0)); };
    canto(575, 105, 2290, 160, false); canto(34, 107, 100, 1525, true); canto(2290, 280, 2236, 1525, true);
  });
  // brilho: concreto mais polido, tinta dos corredores mais fosca, manchas que quebram o reflexo
  const Lr = 1024, Ar = Math.round(Lr * D / W);
  const brilho = V3.tela(Lr, Ar, g => {
    const k = Lr / 2324, yy = v => v / 1584 * Ar; g.fillStyle = 'rgb(255,118,0)'; g.fillRect(0, 0, Lr, Ar); g.fillStyle = 'rgb(255,168,0)';
    for (const [a, b, c, d] of [[765, 322, 862, 1467], [2127, 322, 2224, 1467], [34, 1467, 2290, 1572], [843, 214, 1293, 255], [1687, 214, 2291, 255]]) g.fillRect(a * k, yy(b), (c - a) * k, yy(d) - yy(b));
    g.fillStyle = 'rgb(255,238,0)'; g.fillRect(34 * k, 0, 531 * k, yy(268));
    for (let i = 0; i < 900; i++) { const r = 4 + rnd() * 34, a = rnd() * Lr, b = rnd() * Ar, q = g.createRadialGradient(a, b, 0, a, b, r), v = rnd() < 0.5 ? 200 : 88; q.addColorStop(0, `rgba(255,${v},0,${0.05 + rnd() * 0.13})`); q.addColorStop(1, `rgba(255,${v},0,0)`); g.fillStyle = q; g.fillRect(a - r, b - r, r * 2, r * 2); }
  }, {dado: true});
  const {X0, X1, Z0, Z1} = V3.CASA, cx0 = X0 - 0.7, cx1 = X1 + 0.7, cz0 = Z0 - 0.7, cz1 = Z1 + 0.05;
  const geo = new THREE.PlaneGeometry(cx1 - cx0, cz1 - cz0), uv = geo.attributes.uv;                 // só o chão de dentro
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx0 + uv.getX(i) * (cx1 - cx0)) / W + 0.5, 0.5 - (cz1 - uv.getY(i) * (cz1 - cz0)) / D);
  const chao = new THREE.Mesh(geo, V3.mat('#ffffff', {map: pintura, roughnessMap: brilho, roughness: 1, envMapIntensity: 0.6}));
  chao.rotation.x = -Math.PI / 2; chao.position.set((cx0 + cx1) / 2, 0, (cz0 + cz1) / 2); chao.receiveShadow = true; chao.name = 'chao'; V3.cena.add(chao);
  // em volta do galpão: base escura e o pátio na frente do portão
  const fora = new THREE.Mesh(new THREE.CircleGeometry(460, 48), new THREE.MeshBasicMaterial({color: '#0e1132', toneMapped: false})); V3.fora = fora.material;
  // céu: a cor da hora no horizonte e um pouco mais escura no alto; anda junto com a câmera
  { const g = new THREE.SphereGeometry(1000, 32, 24), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(1 - 0.34 * Math.pow(Math.max(0, p.getY(i) / 1000), 0.7), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const ceu = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: '#0e1132', vertexColors: true, toneMapped: false, fog: false, side: THREE.BackSide, depthWrite: false, depthTest: false})); ceu.renderOrder = -10; ceu.frustumCulled = false; ceu.name = 'ceu'; V3.cena.add(ceu); ceu.material.color = V3.fora.color; V3.animar(() => ceu.position.copy(V3.cam.position), true); }
  fora.rotation.x = -Math.PI / 2; fora.position.y = -0.5; V3.cena.add(fora);
  const base = V3.obra('predio', M.fosco); base.cubo('#3a3f4c', (X0 + X1) / 2, -0.29, (Z0 + Z1) / 2, X1 - X0 + 2.6, 0.56, Z1 - Z0 + 2.4);

  // ---------- textos pintados ----------
  V3.pintado('ENTRADA DE VEÍCULOS', px(409), pz(243.5), 12, 0.98, '#e8e7e3');
  V3.pintado('CAMINHO DO FLOW', px(1070), pz(235), 8.5, 0.86); V3.pintado('CAMINHO DO FLOW', px(1953), pz(235), 8.5, 0.86);
  V3.pintado('CORREDOR DE EXPEDIÇÃO', px(983), pz(1496), 18, 1.22);
  V3.pintado('CORREDOR DE EXPEDIÇÃO', px(811.5), pz(907), 23, 1.52, '#f3f1ec', Math.PI / 2); V3.pintado('CORREDOR DE EXPEDIÇÃO', px(2174), pz(907), 23, 1.52, '#f3f1ec', Math.PI / 2);
  V3.pintado('ÁREA SEGURA PARA PEDESTRES', px(1161), pz(1551.5), 14, 0.92, '#0f7a43');

  // ---------- placas das ruas e do XPT: chapa azul no chão com a barra amarela ----------
  const chapa = V3.obra('chapas', M.tinta), PW = 3.74, PD = 5.4;
  const placa = (xc, zc, desenho) => {
    chapa.laje('#101a63', xc, 0.055, zc, PW + 0.06, 0.11, PD + 0.06, {rc: 0.32, b: 0.035});
    V3.letreiro(PW - 0.06, PD - 0.06, (g, w, h, u) => {
      g.fillStyle = '#0a0d2c'; g.fillRect(0, 0, w, h); V3.caixaR(g, 0, 0, w, h, 0.3 * u); g.fillStyle = '#141d73'; g.fill();
      g.save(); V3.caixaR(g, 0, 0, w, h, 0.3 * u); g.clip(); g.fillStyle = '#f4d91f'; g.fillRect(0, h - 0.2 * u, w, 0.2 * u); g.restore(); desenho(g, w, h, u);
    }, {x: xc, z: zc, y: 0.118, deitado: true, nitido: 0.8});
  };
  for (const r of RUAS) placa(px(r.lado === 'B' ? 911.5 : 2077), r.zPlaca, (g, w, h, u) => { V3.escrever(g, 'RUA', w / 2, h * 0.215, 0.66 * u, '#c6caf0', {peso: 800, esp: 0.14}); V3.escrever(g, String(r.n), w / 2, h * 0.58, 2.05 * u, '#f5f2ec'); });
  for (const xc of [911.5, 2077]) placa(px(xc), pz(1351), (g, w, h, u) => V3.escrever(g, 'XPT', w / 2, h * 0.5, 1.32 * u, '#f5f2ec', {esp: 0.03}));
  // LADO B e LADO A
  for (const [xc, l] of [[902, 'B'], [2091, 'A']]) {
    const w = 5.6, h = 1.72; V3.pilula('', px(xc), pz(309), {w, h, estilo: 'contorno', tam: 0.1});
    V3.letreiro(w, h, (g, W2, H, u) => { V3.escrever(g, 'LADO', W2 * 0.36, H * 0.5, 0.98 * u, '#27306f', {esp: 0.05}); g.fillStyle = '#fde400'; V3.caixaR(g, W2 * 0.7, H * 0.17, W2 * 0.2, H * 0.66, 0.14 * u); g.fill(); V3.escrever(g, l, W2 * 0.8, H * 0.5, 0.98 * u, '#27306f'); }, {x: px(xc), z: pz(309), y: 0.19, deitado: true});
  }

  // ---------- nomes das áreas (as plaquinhas do desenho) ----------
  const P = V3.pilula, V = Math.PI / 2;
  P('ÁREA PS', px(698), pz(264), {w: 5.9, h: 1.5, estilo: 'navy', tam: 0.92});
  P('ÁREA BIG', px(590), pz(630), {w: 8.4, h: 1.74, estilo: 'navy', tam: 1.18, ry: V, fio: 'lado'});
  P('TINTAS E PNEUS', px(590), pz(1126), {w: 13.4, h: 1.74, estilo: 'navy', tam: 1.18, ry: V, fio: 'lado'});
  P('RECEBIMENTO', px(2266), pz(160.5), {w: 5.9, h: 1.24, estilo: 'navy', tam: 0.7, ry: V, fio: 'lado'});
  P('← EXPEDIÇÃO', px(186), pz(1496), {w: 7, h: 1.42, estilo: 'navy', tam: 0.86});
  P(['ÁREA DE', 'REATRIBUIÇÃO'], px(645.5), pz(1382), {w: 9.1, h: 2.9, estilo: 'contorno', tam: 1.06, alto: 0.1});
  P('ÁREA DE SOMBRAS', px(694), pz(1247), {w: 6.6, h: 0.98, tam: 0.54, esp: 0.1}); P('ÁREA DE SOMBRAS', px(2196), pz(1247), {w: 5.3, h: 0.88, tam: 0.44, esp: 0.08});
  P('BANCADA', px(1310), pz(258), {w: 4.7, h: 1, tam: 0.56, esp: 0.08, ry: V}); P('BANCADA', px(1681), pz(258), {w: 4.7, h: 1, tam: 0.56, esp: 0.08, ry: V});
  P('GOLEIRO', px(1563), pz(1364), {w: 4.1, h: 1.08, tam: 0.62, esp: 0.08}); P('PS', px(1628), pz(1460), {w: 1.95, h: 1.08, tam: 0.62, esp: 0.08});
  P('REPROCESSO', px(1412), pz(1474), {w: 5.7, h: 1.08, tam: 0.66, esp: 0.05, estilo: 'laranja'});
}, 10);
